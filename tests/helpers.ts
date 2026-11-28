import { registerUser } from "@/lib/services/users";
import { User } from "@/models/User";

let n = 0;

export async function makeLeader(name = "Líder") {
  const email = `lider${++n}@teste.com`;
  await registerUser({ name, email, password: "senha1234", role: "leader" });
  const doc = (await User.findOne({ email }).lean())!;
  return { id: String(doc._id), email, inviteCode: doc.inviteCode! };
}

export async function makeDisciple(inviteCode: string, name = "Discípulo") {
  const email = `disc${++n}@teste.com`;
  await registerUser({ name, email, password: "senha1234", role: "disciple", inviteCode });
  const doc = (await User.findOne({ email }).lean())!;
  return { id: String(doc._id), email };
}

export const validDevotional = {
  done: true,
  passage: "João 15",
  reflection: "Deus me lembrou de permanecer nele todos os dias.",
};
