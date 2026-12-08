import { cronRoute } from "@/lib/api/handler";
import { sendDailyReminders } from "@/lib/services/reminders";

/** Agendado em vercel.json para 23:00 UTC (20h em Brasília). */
export const GET = cronRoute(sendDailyReminders);
