import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { findSessionUser } from "@/lib/services/users";
import type { Role, SessionUser } from "@/types";

export const homeFor = (role: Role) => (role === "leader" ? "/lider" : "/discipulo");

/**
 * Usuário da sessão conferido no banco: conta apagada, nome ou papel alterados valem na hora,
 * mesmo com um JWT antigo ainda válido no cookie (ADR 0018). Senha trocada derruba as sessões antigas (ADR 0026).
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  return findSessionUser(session?.user?.id, session?.version);
}

/** Camada de backend: toda page/action privada chama isso, independente do proxy. */
export async function requireUser(role?: Role): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (role && user.role !== role) redirect(homeFor(user.role));
  return user;
}
