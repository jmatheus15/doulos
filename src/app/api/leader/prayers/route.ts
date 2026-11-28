import { route } from "@/lib/api/handler";
import { listLeaderPrayers } from "@/lib/services/prayers";

export const GET = route(({ user }) => listLeaderPrayers(user.id), { role: "leader" });
