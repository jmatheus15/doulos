import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { parse, visitorPatchSchema, visitorSchema, visitorVisitSchema } from "@/lib/validation";
import { Visitor } from "@/models/Visitor";
import type { VisitorDTO } from "@/types";

/** Visitante que veio nos últimos 14 dias e o líder ainda não procurou aparece no painel Hoje (ADR 0050). */
export const VISITOR_FOLLOW_DAYS = 14;
export const VISITOR_LIST_LIMIT = 200;

type Lean = { _id: unknown; name: string; invitedBy?: string | null; note?: string | null; visits?: string[] | null; status?: string | null; contactedAt?: Date | null };
const STATUS_ORDER = ["active", "joined", "archived"] as const;

const toDTO = (v: Lean): VisitorDTO => {
  const visits = v.visits ?? [];
  return {
    id: String(v._id),
    name: v.name,
    invitedBy: v.invitedBy ?? "",
    note: v.note ?? "",
    visits,
    status: (STATUS_ORDER as readonly string[]).includes(v.status ?? "") ? (v.status as VisitorDTO["status"]) : "active",
    // Falou depois da última vez que ele veio; se ele voltar, o painel lembra de novo
    contacted: !!v.contactedAt && dayKey(v.contactedAt) >= (visits[0] ?? ""),
  };
};

/** Os visitantes do líder: acompanhando primeiro (quem veio por último no topo), depois os que entraram e os arquivados. */
export async function listVisitors(leaderId: string): Promise<VisitorDTO[]> {
  await connectDB();
  const docs = await Visitor.find({ leader: leaderId }).sort({ updatedAt: -1 }).limit(VISITOR_LIST_LIMIT).lean<Lean[]>();
  return docs
    .map(toDTO)
    .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || (b.visits[0] ?? "").localeCompare(a.visits[0] ?? "") || a.name.localeCompare(b.name));
}

export async function addVisitor(leaderId: string, input: unknown): Promise<VisitorDTO> {
  const { name, invitedBy, note, date } = parse(visitorSchema, input);
  await connectDB();
  const v = await Visitor.create({ leader: leaderId, name, invitedBy, note, visits: [date] });
  return toDTO(v);
}

async function mine(leaderId: string, id: unknown) {
  if (!isValidObjectId(id)) throw new NotFoundError("Visitante não encontrado");
  await connectDB();
  const v = await Visitor.findOne({ _id: id, leader: leaderId });
  if (!v) throw new NotFoundError("Visitante não encontrado"); // de outro líder: 404 (IDOR)
  return v;
}

/** Muda nome, quem convidou, anotação ou situação; `contacted: true` = "Já falei com ele". */
export async function updateVisitor(leaderId: string, id: unknown, input: unknown): Promise<VisitorDTO> {
  const { contacted, ...fields } = parse(visitorPatchSchema, input);
  const v = await mine(leaderId, id);
  v.set(Object.fromEntries(Object.entries(fields).filter(([, x]) => x !== undefined)));
  if (contacted) v.contactedAt = new Date();
  await v.save();
  return toDTO(v);
}

type VisitorDocument = Awaited<ReturnType<typeof mine>>;

/** Veio (ou não) num dia. Voltou: o painel lembra de procurar de novo; arquivado volta a ser acompanhado. */
function applyVisit(v: VisitorDocument, date: string, came: boolean) {
  const visits = new Set(v.visits);
  if (came) visits.add(date);
  else visits.delete(date);
  v.visits = [...visits].sort().reverse();
  if (came && v.visits[0] === date) v.contactedAt = undefined;
  if (came && v.status === "archived") v.status = "active";
}

export async function setVisitorVisit(leaderId: string, id: unknown, input: unknown): Promise<VisitorDTO> {
  const { date, came } = parse(visitorVisitSchema, input);
  const v = await mine(leaderId, id);
  applyVisit(v, date, came);
  await v.save();
  return toDTO(v);
}

/** Visitantes que aparecem na lista de presença (ADR 0051): os acompanhados e quem veio naquele dia. */
export async function attendanceVisitors(leaderId: string, date: string): Promise<{ id: string; name: string; present: boolean }[]> {
  await connectDB();
  const docs = await Visitor.find({ leader: leaderId, $or: [{ status: "active" }, { visits: date }] })
    .sort({ "visits.0": -1, name: 1 })
    .limit(VISITOR_LIST_LIMIT)
    .select("name visits")
    .lean();
  return docs.map((v) => ({ id: String(v._id), name: v.name, present: v.visits.includes(date) }));
}

/** Marca na presença quem dos visitantes veio naquele dia (ADR 0051). Visitante de outro líder: 422, como na presença. */
export async function setVisitorsAt(leaderId: string, date: string, ids: string[]): Promise<void> {
  const present = new Set(ids);
  await connectDB();
  const docs = await Visitor.find({ leader: leaderId, $or: [{ _id: { $in: [...present] } }, { visits: date }] });
  if (docs.filter((d) => present.has(String(d._id))).length !== present.size) throw new ValidationError("Lista de visitantes inválida");
  for (const v of docs) {
    const came = present.has(String(v._id));
    if (came === v.visits.includes(date)) continue;
    applyVisit(v, date, came);
    await v.save();
  }
}

export async function deleteVisitor(leaderId: string, id: unknown): Promise<void> {
  const v = await mine(leaderId, id);
  await v.deleteOne();
}

/** Para o painel Hoje: visitantes que vieram há pouco e ainda esperam uma palavra do líder. */
export async function visitorsToFollow(leaderId: string, today = dayKey()): Promise<VisitorDTO[]> {
  await connectDB();
  const docs = await Visitor.find({ leader: leaderId, status: "active", "visits.0": { $gte: addDays(today, -VISITOR_FOLLOW_DAYS) } })
    .sort({ "visits.0": -1 })
    .limit(VISITOR_LIST_LIMIT)
    .lean<Lean[]>();
  return docs.map(toDTO).filter((v) => !v.contacted);
}
