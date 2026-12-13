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
  onboarded: boolean; // já viu as boas-vindas do primeiro acesso (ADR 0030)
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
  praying: string[]; // nomes de quem está orando por este pedido (ADR 0026)
  prayingByMe: boolean;
  updates: { text: string; createdAt: string }[]; // atualizações do autor (ADR 0031)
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
  trail: TrailProgress; // trilha de discipulado (ADR 0028)
  attendance: { date: string; present: boolean }[]; // últimos encontros com presença marcada (ADR 0029)
}

/** Anotação privada do líder sobre um discípulo. O discípulo nunca vê. */
export interface NoteDTO {
  id: string;
  text: string;
  createdAt: string;
}

/** Leitura do grupo definida pelo líder (ADR 0021). */
export interface GroupReading {
  passage: string; // no plano, o capítulo de hoje ("João 3")
  note: string;
  since: string; // YYYY-MM-DD em que o líder definiu (no plano, o dia 1)
  plan: { book: string; day: number; total: number } | null; // um capítulo por dia (ADR 0029)
}

/** Resumo da semana do grupo para o líder (ADR 0025). "Semana" = os últimos 7 dias, terminando hoje. */
export interface WeeklySummary {
  disciples: number;
  days: { date: string; done: number }[]; // quantos fizeram o devocional em cada dia
  thisWeek: number; // devocionais nos últimos 7 dias
  lastWeek: number; // devocionais nos 7 dias anteriores
  ranking: { id: string; name: string; thisWeek: number; lastWeek: number }[]; // dias feitos (0 a 7)
  missing: { id: string; name: string; lastDate: string | null; days: number | null }[]; // 3+ dias sem devocional
  prayers: { opened: number; answered: number };
}

/** Próximo encontro do grupo, definido pelo líder (ADR 0026). */
export interface GroupMeeting {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  place: string;
}

/** Trilha de discipulado (ADR 0028). */
export interface TrailDTO {
  stages: { id: string; title: string; description: string; done: number; lessons: { slug: string; title: string; passage: string; done: boolean }[] }[];
  done: number;
  total: number;
  next: string | null; // primeira lição ainda não concluída
}

/** A trilha do grupo como o líder a edita (ADR 0033). */
export interface TrailEditorDTO {
  stages: {
    id: string;
    title: string;
    description: string;
    lessons: { slug: string; title: string; passage: string; text: string[]; question: string; custom: boolean; edited: boolean }[];
  }[];
}

export interface LessonDTO {
  slug: string;
  title: string;
  passage: string;
  text: string[];
  question: string;
  stage: string;
  answer: string; // "" se ainda não concluiu
  completedAt: string | null;
  next: string | null; // lição seguinte na ordem da trilha
}

/** O que o líder vê da trilha de um discípulo. */
export interface TrailProgress {
  done: number;
  total: number;
  current: string | null; // etapa da próxima lição; null se concluiu tudo
  answers: { slug: string; title: string; stage: string; answer: string; completedAt: string }[];
}

/** Encontro que já chegou e pode ter a presença marcada (ADR 0029). */
export interface AttendanceMeeting extends GroupMeeting {
  present: string[]; // ids dos discípulos presentes
}

/** Relatório do mês do grupo (ADR 0034). Só conta os discípulos que estão no grupo hoje. */
export interface MonthlyReport {
  month: string; // YYYY-MM
  label: string; // "dezembro de 2026"
  days: number; // dias contados: o mês inteiro, ou até hoje no mês atual
  meetings: number; // encontros com presença marcada
  totals: { devotionals: number; attended: number; prayersOpened: number; prayersAnswered: number; lessons: number };
  disciples: { id: string; name: string; devotionals: number; attended: number; prayersOpened: number; prayersAnswered: number; lessons: number }[];
  prev: string | null; // mês anterior (até o mês em que o líder entrou)
  next: string | null; // mês seguinte (até o atual)
}
