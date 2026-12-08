import { route } from "@/lib/api/handler";
import { addNote } from "@/lib/services/notes";

/** Nova anotação privada do líder sobre o discípulo (as existentes vêm em GET /api/leader/disciples/:id). */
export const POST = route<{ id: string }>(({ user, params, body }) => addNote(user.id, params.id, body), { role: "leader", status: 201 });
