import { route } from "@/lib/api/handler";
import { deleteNote, setNoteDone } from "@/lib/services/notes";

export const DELETE = route<{ id: string; noteId: string }>(({ user, params }) => deleteNote(user.id, params.id, params.noteId), { role: "leader" });

/** Próximo passo feito ou reaberto: { done } (ADR 0043). */
export const PATCH = route<{ id: string; noteId: string }>(({ user, params, body }) => setNoteDone(user.id, params.id, params.noteId, body), { role: "leader" });
