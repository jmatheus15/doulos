import { route } from "@/lib/api/handler";
import { listGroupPrayers } from "@/lib/services/prayers";

/** Mural: só pedidos que os discípulos do grupo marcaram como "todo o grupo". */
export const GET = route(({ user }) => listGroupPrayers(user.id), { role: "disciple" });
