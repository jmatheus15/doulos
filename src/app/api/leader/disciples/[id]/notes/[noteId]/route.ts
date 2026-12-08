import { route } from "@/lib/api/handler";
import { deleteNote } from "@/lib/services/notes";

export const DELETE = route<{ id: string; noteId: string }>(({ user, params }) => deleteNote(user.id, params.id, params.noteId), { role: "leader" });
