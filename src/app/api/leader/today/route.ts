import { route } from "@/lib/api/handler";
import { getLeaderToday } from "@/lib/services/leader-today";

/** Painel "Hoje" do líder (ADR 0047): motivos de cuidado, caixa "Para responder", próximos passos e aniversários. */
export const GET = route(({ user }) => getLeaderToday(user.id), { role: "leader" });
