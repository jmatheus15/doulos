import { route } from "@/lib/api/handler";
import { deleteAccount, getAccount, updateProfile } from "@/lib/services/users";

/** Minha conta: dados, nome e exclusão (com a senha). */
export const GET = route(({ user }) => getAccount(user.id));

export const PATCH = route(({ user, body }) => updateProfile(user.id, body));

export const DELETE = route(({ user, body }) => deleteAccount(user.id, body));
