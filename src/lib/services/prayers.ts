import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { notify } from "@/lib/services/notify";
import { answeredSchema, parse, prayerSchema, prayerUpdateSchema, prayingSchema } from "@/lib/validation";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { GroupPrayerDTO, PrayerDTO, PrayerVisibility } from "@/types";

type Lean = {
  _id: unknown;
  user?: unknown;
  text: string;
  answered: boolean;
  createdAt: Date;
  visibility?: PrayerVisibility | null;
  prayingBy?: unknown[] | null;
  updates?: { text: string; createdAt: Date }[] | null;
};

const toDTO = (p: Lean, viewer: string, names: Map<string, string>): PrayerDTO => {
  const praying = (p.prayingBy ?? []).map(String);
  return {
    id: String(p._id),
    text: p.text,
    answered: p.answered,
    createdAt: p.createdAt.toISOString(),
    visibility: p.visibility === "group" ? "group" : "leader",
    praying: praying.map((id) => names.get(id) ?? "").filter(Boolean),
    prayingByMe: praying.includes(viewer),
    updates: (p.updates ?? []).map((u) => ({ text: u.text, createdAt: u.createdAt.toISOString() })),
  };
};

/** Converte a lista buscando de uma vez os nomes de quem está orando (ADR 0026). */
async function toDTOs(list: Lean[], viewer: string): Promise<PrayerDTO[]> {
  const ids = [...new Set(list.flatMap((p) => (p.prayingBy ?? []).map(String)))];
  const people = ids.length ? await User.find({ _id: { $in: ids } }).select("name").lean() : [];
  const names = new Map(people.map((u) => [String(u._id), u.name]));
  return list.map((p) => toDTO(p, viewer, names));
}

const ORDER = { answered: 1, createdAt: -1 } as const;

export async function createPrayer(userId: string, input: unknown): Promise<PrayerDTO> {
  const { text, visibility } = parse(prayerSchema, input);
  await connectDB();
  const doc = await Prayer.create({ user: userId, text, visibility });
  // O líder fica sabendo do pedido novo; o texto não vai na notificação (tela de bloqueio, ADR 0027)
  const author = await User.findById(userId).select("name leader").lean();
  if (author?.leader) await notify([author.leader], { title: `${author.name} fez um pedido de oração`, body: "Toque para ver e orar.", url: "/lider/oracao" });
  return toDTO(doc.toObject(), userId, new Map());
}

export async function listPrayers(userId: string): Promise<PrayerDTO[]> {
  await connectDB();
  const list = await Prayer.find({ user: userId }).sort(ORDER).lean<Lean[]>();
  return toDTOs(list, userId);
}

/** Pedidos com autor. `filter` decide o que entra: o mural só recebe visibility "group". */
async function withAuthors(
  viewer: string,
  members: { _id: Types.ObjectId; name: string }[],
  filter: Record<string, unknown>,
  limit: number,
): Promise<GroupPrayerDTO[]> {
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const list = await Prayer.find({ user: { $in: members.map((m) => m._id) }, ...filter })
    .sort(ORDER)
    .limit(limit)
    .lean<Lean[]>();
  const dtos = await toDTOs(list, viewer);
  return dtos.map((d, i) => ({ ...d, authorId: String(list[i].user), author: names.get(String(list[i].user)) ?? "" }));
}

/** Mural do grupo, visto por um discípulo: só pedidos marcados para o grupo, só do próprio grupo. */
export async function listGroupPrayers(discipleId: string, limit = 50): Promise<GroupPrayerDTO[]> {
  await connectDB();
  const me = await User.findById(discipleId).select("leader").lean();
  if (!me?.leader) return [];
  const members = await User.find({ leader: me.leader, role: "disciple" }).select("name").lean();
  return withAuthors(discipleId, members, { visibility: "group" }, limit);
}

/** Todos os pedidos dos discípulos do líder (grupo e "só para o líder"). */
export async function listLeaderPrayers(leaderId: string, limit = 100): Promise<GroupPrayerDTO[]> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple" }).select("name").lean();
  return withAuthors(leaderId, members, {}, limit);
}

// Toda alteração filtra por { _id, user }: pedido de outra pessoa responde 404 (IDOR).
const notFound = () => new NotFoundError("Pedido não encontrado");

export async function setPrayerAnswered(userId: string, id: unknown, input: unknown): Promise<PrayerDTO> {
  const { answered } = parse(answeredSchema, input);
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const before = await Prayer.findOneAndUpdate(
    { _id: id, user: userId },
    // "Deus respondeu" volta para a caixa do líder (ADR 0041)
    answered ? { $set: { answered, answeredAt: new Date(), leaderSeen: false } } : { $set: { answered }, $unset: { answeredAt: 1 } },
    { returnDocument: "before" },
  ).lean<Lean>();
  if (!before) throw notFound();
  // Quem estava orando fica sabendo da resposta, uma vez (ADR 0031)
  if (answered && !before.answered) await notifyPraying(before, (name) => `Deus respondeu o pedido de ${name}!`);
  return (await toDTOs([{ ...before, answered }], userId))[0];
}

export async function deletePrayer(userId: string, id: unknown): Promise<void> {
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const res = await Prayer.deleteOne({ _id: id, user: userId });
  if (res.deletedCount !== 1) throw notFound();
}

/**
 * "Estou orando por você" (ADR 0026). Discípulo: só pedidos do mural do próprio grupo.
 * Líder: qualquer pedido dos seus discípulos. Fora disso, 404 (não revela que o pedido existe).
 */
export async function setPraying(userId: string, id: unknown, input: unknown): Promise<{ praying: boolean; count: number }> {
  const { praying } = parse(prayingSchema, input);
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const [me, prayer] = await Promise.all([User.findById(userId).select("role leader").lean(), Prayer.findById(id).select("user visibility").lean()]);
  const author = prayer && (await User.findById(prayer.user).select("leader").lean());
  const group = me?.role === "leader" ? userId : me?.leader && String(me.leader);
  const allowed = author && group && String(author.leader) === group && (me?.role === "leader" || prayer.visibility === "group");
  if (!allowed) throw notFound();
  // O líder orando já viu o pedido: sai da caixa "Para responder" (ADR 0041)
  const seen = praying && me?.role === "leader" ? { $set: { leaderSeen: true } } : {};
  const before = await Prayer.findByIdAndUpdate(id, praying ? { $addToSet: { prayingBy: userId }, ...seen } : { $pull: { prayingBy: userId } }, {
    returnDocument: "before",
  }).lean();
  const ids = (before?.prayingBy ?? []).map(String);
  const was = ids.includes(userId);
  // Só avisa quando a pessoa começa a orar (tocar de novo não repete) e nunca a si mesma (ADR 0027)
  if (praying && !was && String(prayer.user) !== userId) {
    const meDoc = await User.findById(userId).select("name").lean();
    await notify([String(prayer.user)], { title: `${meDoc?.name ?? "Alguém"} está orando pelo seu pedido`, body: "Toque para ver.", url: "/discipulo/oracao" });
  }
  return { praying, count: ids.length + (praying && !was ? 1 : 0) - (!praying && was ? 1 : 0) };
}

export const MAX_PRAYER_UPDATES = 20;

/** Avisa quem está orando pelo pedido (menos o autor); líder e discípulos abrem telas diferentes (ADR 0031). */
async function notifyPraying(prayer: Lean, title: (author: string) => string) {
  const author = await User.findById(prayer.user).select("name leader").lean();
  if (!author) return;
  const ids = (prayer.prayingBy ?? []).map(String).filter((id) => id !== String(prayer.user));
  const leader = author.leader ? String(author.leader) : null;
  const disciples = ids.filter((id) => id !== leader);
  const payload = { title: title(author.name), body: "Toque para ver." };
  await notify(disciples, { ...payload, url: "/discipulo/oracao" });
  if (leader && ids.includes(leader)) await notify([leader], { ...payload, url: "/lider/oracao" });
}

/** O autor conta como está o pedido; quem está orando recebe um aviso (ADR 0031). Até 20 por pedido. */
export async function addPrayerUpdate(userId: string, id: unknown, input: unknown): Promise<PrayerDTO> {
  const { text } = parse(prayerUpdateSchema, input);
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const doc = await Prayer.findOneAndUpdate(
    { _id: id, user: userId, [`updates.${MAX_PRAYER_UPDATES - 1}`]: { $exists: false } },
    { $push: { updates: { text, createdAt: new Date() } }, $set: { leaderSeen: false } }, // novidade para o líder (ADR 0041)
    { returnDocument: "after" },
  ).lean<Lean>();
  if (!doc) {
    if (await Prayer.exists({ _id: id, user: userId })) throw new ValidationError(`Este pedido já tem ${MAX_PRAYER_UPDATES} atualizações`);
    throw notFound();
  }
  await notifyPraying(doc, (name) => `${name} atualizou um pedido de oração`);
  return (await toDTOs([doc], userId))[0];
}
