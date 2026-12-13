import { CalendarDays, MapPin } from "lucide-react";
import { addDays, dayKey, formatLongDay } from "@/lib/dates";
import type { GroupMeeting } from "@/types";

/** "Hoje" / "Amanhã" / "Sábado, 12 de dezembro". */
export const dayWhen = (date: string, today = dayKey()) => (date === today ? "Hoje" : date === addDays(today, 1) ? "Amanhã" : formatLongDay(date));

/** "Hoje, às 19:30" / "Amanhã, às 19:30" / "Sábado, 12 de dezembro, às 19:30". */
export function meetingWhen({ date, time }: Pick<GroupMeeting, "date" | "time">, today = dayKey()) {
  return `${dayWhen(date, today)}, às ${time}`;
}

/** Visita do líder (ADR 0050): "Hoje, às 19:00" ou, sem horário, "Sábado, 19 de dezembro". */
export const visitWhen = ({ date, time }: { date: string; time: string }) => (time ? meetingWhen({ date, time }) : dayWhen(date));

/** Próximo encontro do grupo, com o local abrindo no mapa do celular (ADR 0026). `children`: ações por baixo. */
export function MeetingCard({ meeting, children }: { meeting: GroupMeeting; children?: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border border-primary/20 bg-card p-4">
      <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="grid gap-1">
        <p className="text-sm text-muted-foreground wrap-anywhere">{meeting.title ? `Próximo encontro: ${meeting.title}` : "Próximo encontro do grupo"}</p>
        <p className="text-lg leading-snug font-semibold">{meetingWhen(meeting)}</p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meeting.place)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <MapPin className="size-3.5 shrink-0" aria-hidden /> {meeting.place}
        </a>
        {children /* ações do discípulo, como "Vou" (ADR 0052) */}
      </div>
    </div>
  );
}
