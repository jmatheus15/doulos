export type Role = "leader" | "disciple";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}


/** Dados da página "Minha conta". */
export interface AccountDTO extends SessionUser {
  inviteCode: string | null; // líder
  leaderName: string | null; // discípulo: nome do líder do grupo (null = sem grupo)
  emailReminders: boolean; // lembrete diário também por e-mail
}

export interface DevotionalDTO {
  id: string;
  date: string; // YYYY-MM-DD no fuso de Brasília
  passage: string;
  reflection: string;
  private: boolean;
  reply: string;
  amen: boolean;
}

export interface StreakInfo {
  current: number;
  longest: number;
  total: number;
  doneToday: boolean;
  graceDays: string[]; // folgas usadas na sequência atual (ADR 0020)
}

export interface DayStatus {
  date: string;
  done: boolean;
}

export type PrayerVisibility = "group" | "leader";

export interface PrayerDTO {
  id: string;
  text: string;
  answered: boolean;
  createdAt: string;
  visibility: PrayerVisibility;
}

export interface GroupPrayerDTO extends PrayerDTO {
  author: string;
  authorId: string;
}

export interface DiscipleSummary {
  id: string;
  name: string;
  doneToday: boolean;
  streak: number;
  lastDate: string | null;
}

export interface DiscipleOverview {
  today: DevotionalDTO | null;
  streak: StreakInfo;
  week: DayStatus[];
  history: DevotionalDTO[];
  year: DayStatus[]; // calendário do ano (53 semanas)
}

export interface DiscipleDetail extends DiscipleOverview {
  name: string;
  email: string;
  prayers: PrayerDTO[];
  notes: NoteDTO[]; // anotações privadas do líder (ADR 0021)
}

/** Anotação privada do líder sobre um discípulo. O discípulo nunca vê. */
export interface NoteDTO {
  id: string;
  text: string;
  createdAt: string;
}

/** Leitura do grupo definida pelo líder (ADR 0021). */
export interface GroupReading {
  passage: string;
  note: string;
  since: string; // YYYY-MM-DD em que o líder definiu
}
