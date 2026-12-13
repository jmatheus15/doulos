import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { addDays, dayKey } from "@/lib/dates";
import { notePatchSchema, noteSchema, parse } from "@/lib/validation";
import { Note } from "@/models/Note";
import { User } from "@/models/User";
import type { FollowUp, NoteDTO } from "@/types";

type Lean = { _id: unknown; text: string; createdAt: Date; followUpOn?: string | null; doneAt?: Date | null };
const toDTO = (n: Lean): NoteDTO => ({
  id: String(n._id),
  text: n.text,
  createdAt: n.createdAt.toISOString(),
  followUpOn: n.followUpOn ?? null,
  done: !!n.doneAt,
});

/** Anotação só existe entre o líder e um discípulo do grupo dele; fora disso é 404 (IDOR). */
export async function assertMyDisciple(leaderId: string, discipleId: string) {
  if (!isValidObjectId(discipleId)) throw new NotFoundError("Discípulo não encontrado");
  await connectDB();
  if (!(await User.exists({ _id: discipleId, leader: leaderId, role: "disciple" }))) throw new NotFoundError("Discípulo não encontrado");
}

/** Anotações do líder sobre o discípulo, mais recentes primeiro (quem chama já conferiu o grupo). */
export async function listNotes(leaderId: string, discipleId: string): Promise<NoteDTO[]> {
  await connectDB();
  const notes = await Note.find({ leader: leaderId, disciple: discipleId }).sort({ createdAt: -1 }).lean<Lean[]>();
  return notes.map(toDTO);
}

export async function addNote(leaderId: string, discipleId: string, input: unknown): Promise<NoteDTO> {
  const { text, followUpOn } = parse(noteSchema, input);
  await assertMyDisciple(leaderId, discipleId);
  const note = await Note.create({ leader: leaderId, disciple: discipleId, text, followUpOn });
  return toDTO(note);
}

export async function deleteNote(leaderId: string, discipleId: string, noteId: string): Promise<void> {
  if (!isValidObjectId(noteId) || !isValidObjectId(discipleId)) throw new NotFoundError("Anotação não encontrada");
  await connectDB();
  const res = await Note.deleteOne({ _id: noteId, leader: leaderId, disciple: discipleId });
  if (res.deletedCount !== 1) throw new NotFoundError("Anotação não encontrada");
}

/** Marca o próximo passo da anotação como feito (ou reabre). Só a anotação do próprio líder (IDOR → 404). */
export async function setNoteDone(leaderId: string, discipleId: string, noteId: string, input: unknown): Promise<NoteDTO> {
  const { done } = parse(notePatchSchema, input);
  if (!isValidObjectId(noteId) || !isValidObjectId(discipleId)) throw new NotFoundError("Anotação não encontrada");
  await connectDB();
  const note = await Note.findOneAndUpdate(
    { _id: noteId, leader: leaderId, disciple: discipleId },
    done ? { $set: { doneAt: new Date() } } : { $unset: { doneAt: 1 } },
    { returnDocument: "after" },
  ).lean<Lean>();
  if (!note) throw new NotFoundError("Anotação não encontrada");
  return toDTO(note);
}

/** Próximos passos ainda não feitos: atrasados e dos próximos `days` dias, do mais antigo para o mais novo (ADR 0043). */
export async function listFollowUps(leaderId: string, today = dayKey(), days = 7): Promise<FollowUp[]> {
  await connectDB();
  const notes = await Note.find({ leader: leaderId, followUpOn: { $lte: addDays(today, days) }, doneAt: { $exists: false } })
    .sort({ followUpOn: 1 })
    .populate<{ disciple: { _id: unknown; name: string } | null }>("disciple", "name")
    .lean();
  return notes
    .filter((n) => n.disciple)
    .map((n) => ({ noteId: String(n._id), discipleId: String(n.disciple!._id), name: n.disciple!.name, text: n.text, followUpOn: n.followUpOn! }));
}
