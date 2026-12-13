import { route } from "@/lib/api/handler";
import { addVisitor, listVisitors } from "@/lib/services/visitors";

/** Visitantes do encontro (ADR 0050). */
export const GET = route(({ user }) => listVisitors(user.id), { role: "leader" });

/** Novo visitante: { name, date (primeira vez que veio), invitedBy?, note? }. */
export const POST = route(({ user, body }) => addVisitor(user.id, body), { role: "leader", status: 201 });
