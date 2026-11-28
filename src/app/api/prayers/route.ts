import { route } from "@/lib/api/handler";
import { createPrayer, listPrayers } from "@/lib/services/prayers";

export const GET = route(({ user }) => listPrayers(user.id), { role: "disciple" });

export const POST = route(({ user, body }) => createPrayer(user.id, body), { role: "disciple", status: 201 });
