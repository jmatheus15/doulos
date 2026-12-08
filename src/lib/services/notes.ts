import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { noteSchema, parse } from "@/lib/validation";
import { Note } from "@/models/Note";
import { User } from "@/models/User";
import type { NoteDTO } from "@/types";

type Lean = { _id: unknown; text: string; createdAt: Date };
const toDTO = (n: Lean): NoteDTO => ({ id: String(n._id), text: n.text, createdAt: n.createdAt.toISOString() });

/** Anotação só existe entre o líder e um discípulo do grupo dele; fora disso é 404 (IDOR). */
async function assertMyDisciple(leaderId: string, discipleId: string) {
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
  const { text } = parse(noteSchema, input);
  await assertMyDisciple(leaderId, discipleId);
  const note = await Note.create({ leader: leaderId, disciple: discipleId, text });
  return toDTO(note);
}

export async function deleteNote(leaderId: string, discipleId: string, noteId: string): Promise<void> {
  if (!isValidObjectId(noteId) || !isValidObjectId(discipleId)) throw new NotFoundError("Anotação não encontrada");
  await connectDB();
  const res = await Note.deleteOne({ _id: noteId, leader: leaderId, disciple: discipleId });
  if (res.deletedCount !== 1) throw new NotFoundError("Anotação não encontrada");
}
