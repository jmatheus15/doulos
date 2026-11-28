import { route } from "@/lib/api/handler";
import { getLeaderDashboard } from "@/lib/services/group";

export const GET = route(({ user }) => getLeaderDashboard(user.id), { role: "leader" });
