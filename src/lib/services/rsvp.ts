import { connectDB } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { meetingDays } from "@/lib/services/meeting";
import { parse, rsvpSchema } from "@/lib/validation";
import { Rsvp } from "@/models/Rsvp";
import { User } from "@/models/User";
import type { RsvpSummary } from "@/types";

/** O discípulo diz se vai ao encontro daquele dia (ADR 0052). Só para um dia de encontro do próprio grupo, de hoje em diante. */
export async function setRsvp(userId: string, input: unknown): Promise<{ date: string; going: boolean }> {
  const { date, going } = parse(rsvpSchema, input);
  await connectDB();
  const me = await User.findById(userId).select("leader").lean();
  if (!me?.leader) throw new NotFoundError("Você ainda não está num grupo");
  const leader = await User.findById(me.leader).select("meeting schedule").lean();
  if (!meetingDays(leader, date, date).some((m) => !m.skipped)) throw new ValidationError("Não há encontro do grupo nesse dia");
  await Rsvp.updateOne({ user: userId, date }, { $set: { leader: me.leader, going } }, { upsert: true });
  return { date, going };
}

/** A resposta do discípulo para o encontro daquele dia: true, false ou null (ainda não respondeu). */
export async function getMyRsvp(userId: string, date: string): Promise<boolean | null> {
  await connectDB();
  return (await Rsvp.findOne({ user: userId, date }).select("going").lean())?.going ?? null;
}

/** Quem vai, quem não vai e quem ainda não respondeu, entre os discípulos que estão no grupo hoje. */
export async function getRsvpSummary(leaderId: string, date: string): Promise<RsvpSummary> {
  await connectDB();
  const [members, answers] = await Promise.all([
    User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean(),
    Rsvp.find({ leader: leaderId, date }).select("user going").lean(),
  ]);
  const by = new Map(answers.map((a) => [String(a.user), a.going]));
  const pick = (v: boolean | undefined) => members.filter((m) => by.get(String(m._id)) === v).map((m) => m.name);
  return { date, going: pick(true), notGoing: pick(false), pending: pick(undefined) };
}

