import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { assertMyDisciple } from "@/lib/services/notes";
import { parse, visitPatchSchema, visitSchema } from "@/lib/validation";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import type { VisitDTO, VisitsPanel } from "@/types";

export const RECENT_VISITS = 20;

type Lean = { _id: unknown; disciple: unknown; date: string; time?: string | null; note?: string | null };
const toDTO = (v: Lean, name: string): VisitDTO => ({ id: String(v._id), discipleId: String(v.disciple), name, date: v.date, time: v.time ?? "", note: v.note ?? "" });

/**
 * Painel das visitas às casas (ADR 0050): a agenda, as últimas feitas e cada discípulo com a última e a próxima visita,
 * quem nunca foi visitado primeiro, depois quem está há mais tempo sem visita e, no fim, quem já tem visita marcada. Só discípulos que estão no grupo hoje.
 */
export async function getVisitsPanel(leaderId: string, today = dayKey()): Promise<VisitsPanel> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean();
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const visits = await Visit.find({ leader: leaderId, disciple: { $in: members.map((m) => m._id) } })
    .sort({ date: -1, time: -1 })
    .lean<Lean[]>();
  const dtos = visits.map((v) => toDTO(v, names.get(String(v.disciple)) ?? ""));

  const disciples = members.map((m) => {
    const own = dtos.filter((v) => v.discipleId === String(m._id));
    return {
      id: String(m._id),
      name: m.name,
      lastVisit: own.find((v) => v.date <= today)?.date ?? null,
      nextVisit: own.filter((v) => v.date >= today).at(-1)?.date ?? null,
    };
  });
  // Quem já tem visita marcada vai para o fim: não pede ação agora
  disciples.sort((a, b) => Number(!!a.nextVisit) - Number(!!b.nextVisit) || (a.lastVisit ?? "").localeCompare(b.lastVisit ?? "") || a.name.localeCompare(b.name));

  return {
    upcoming: dtos.filter((v) => v.date >= today).reverse(),
    recent: dtos.filter((v) => v.date < today).slice(0, RECENT_VISITS),
    disciples,
  };
}

/** Agenda (data futura) ou registra (hoje ou antes) uma visita a um discípulo do grupo. */
export async function addVisit(leaderId: string, input: unknown): Promise<VisitDTO> {
  const { disciple, date, time, note } = parse(visitSchema, input);
  await assertMyDisciple(leaderId, disciple);
  const [v, d] = await Promise.all([Visit.create({ leader: leaderId, disciple, date, time, note }), User.findById(disciple).select("name").lean()]);
  return toDTO(v, d?.name ?? "");
}

export async function updateVisit(leaderId: string, id: unknown, input: unknown): Promise<VisitDTO> {
  const fields = parse(visitPatchSchema, input);
  if (!isValidObjectId(id)) throw new NotFoundError("Visita não encontrada");
  await connectDB();
  const set = Object.fromEntries(Object.entries(fields).filter(([, x]) => x !== undefined));
  const v = await Visit.findOneAndUpdate({ _id: id, leader: leaderId }, { $set: set }, { returnDocument: "after" })
    .populate<{ disciple: { _id: unknown; name: string } | null }>("disciple", "name")
    .lean();
  if (!v) throw new NotFoundError("Visita não encontrada");
  return toDTO({ ...v, disciple: v.disciple?._id ?? "" }, v.disciple?.name ?? "");
}

export async function deleteVisit(leaderId: string, id: unknown): Promise<void> {
  if (!isValidObjectId(id)) throw new NotFoundError("Visita não encontrada");
  await connectDB();
  const res = await Visit.deleteOne({ _id: id, leader: leaderId });
  if (res.deletedCount !== 1) throw new NotFoundError("Visita não encontrada");
}

/** Visitas marcadas de hoje a `days` dias, para o painel Hoje. */
export async function upcomingVisits(leaderId: string, today = dayKey(), days = 7): Promise<VisitDTO[]> {
  await connectDB();
  const visits = await Visit.find({ leader: leaderId, date: { $gte: today, $lte: addDays(today, days) } })
    .sort({ date: 1, time: 1 })
    .populate<{ disciple: { _id: unknown; name: string; leader?: unknown } | null }>("disciple", "name leader")
    .lean();
  return visits
    .filter((v) => v.disciple && String(v.disciple.leader) === leaderId) // saiu do grupo: a visita não vale mais
    .map((v) => toDTO({ ...v, disciple: v.disciple!._id }, v.disciple!.name));
}
