import { route } from "@/lib/api/handler";
import { getGroupReading } from "@/lib/services/reading";

/** Leitura do grupo: a do líder (para ele mesmo) ou a do líder do discípulo. null se não houver. */
export const GET = route(({ user }) => getGroupReading(user.id));
