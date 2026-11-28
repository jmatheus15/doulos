import { route } from "@/lib/api/handler";
import { deletePrayer, setPrayerAnswered } from "@/lib/services/prayers";

export const PATCH = route<{ id: string }>(({ user, params, body }) => setPrayerAnswered(user.id, params.id, body), { role: "disciple" });

export const DELETE = route<{ id: string }>(({ user, params }) => deletePrayer(user.id, params.id), { role: "disciple" });
