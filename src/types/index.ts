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
  reminderHour: number; // hora do lembrete em Brasília (ADR 0053)
  onboarded: boolean; // já viu as boas-vindas do primeiro acesso (ADR 0030)
  birthDate: string | null; // YYYY-MM-DD (ADR 0043)
  talkRequest: TalkRequest | null; // discípulo: pediu para conversar com o líder (ADR 0042)
  journey: { step: string; date: string }[]; // etapas marcadas pelo líder (ADR 0044 e 0054)
}

export interface TalkRequest {
  at: string; // ISO
  note: string;
}

export interface DevotionalDTO {
  id: string;
  date: string; // YYYY-MM-DD no fuso de Brasília
  passage: string;
  reflection: string;
  private: boolean;
  reply: string;
  amen: boolean;
  highlight?: boolean; // só na visão do líder: destacado para a pauta do encontro (ADR 0045)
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
  week: boolean[]; // últimos 7 dias, do mais antigo para hoje (cartão do discípulo, ADR 0047)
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
  birthDate: string | null;
  talkRequest: TalkRequest | null;
  journey: { step: string; date: string }[]; // etapas marcadas pelo líder (ADR 0044)
  timeline: TimelineItem[]; // linha do tempo da caminhada, da mais recente para a mais antiga
}

/** Um marco na linha do tempo do discípulo (ADR 0044). */
export interface TimelineItem {
  date: string; // YYYY-MM-DD
  kind: "joined" | "first_devotional" | "journey" | "lesson" | "prayer_answered" | "visit";
  text: string;
}

/** Anotação privada do líder sobre um discípulo. O discípulo nunca vê. */
export interface NoteDTO {
  id: string;
  text: string;
  createdAt: string;
  followUpOn: string | null; // próximo passo: voltar a falar nesse dia (ADR 0043)
  done: boolean;
}

/** Caixa "Para responder" do líder (ADR 0041): o que chegou e ainda não foi visto. */
export type InboxItem = { id: string; discipleId: string; discipleName: string; at: string } & (
  | { kind: "devotional"; date: string; passage: string; reflection: string; highlight: boolean }
  | { kind: "prayer"; text: string; visibility: PrayerVisibility; answered: boolean; update: string | null; prayingByMe: boolean }
  | { kind: "lesson"; slug: string; title: string; answer: string }
);

/** Motivo para o líder cuidar de alguém hoje (ADR 0042), do mais urgente para o menos. */
export type CareReason =
  | { kind: "talk"; note: string; since: string } // pediu para conversar (ISO)
  | { kind: "missing"; days: number; streak: number } // dias sem devocional; streak = sequência que tinha
  | { kind: "new"; days: number } // entrou há `days` dias e ainda não fez nenhum
  | { kind: "absent"; meetings: number } // faltou aos últimos encontros
  | { kind: "prayer"; days: number; text: string }; // pedido aberto sem notícia há `days` dias

export interface CareAlert {
  id: string;
  name: string;
  reasons: CareReason[];
}

export interface Birthday {
  id: string;
  name: string;
  date: string; // próximo aniversário (YYYY-MM-DD)
  inDays: number; // 0 = hoje
}

export interface FollowUp {
  noteId: string;
  discipleId: string;
  name: string;
  text: string;
  followUpOn: string;
}

/** Painel "Hoje" do líder (ADR 0047): só o que pede ação. */
export interface LeaderToday {
  alerts: CareAlert[];
  inbox: InboxItem[];
  followUps: FollowUp[]; // vencidos ou para os próximos 7 dias
  birthdays: Birthday[]; // próximos 14 dias
  visits: VisitDTO[]; // visitas agendadas de hoje a 7 dias (ADR 0050)
  visitors: VisitorDTO[]; // visitantes que vieram nos últimos 14 dias e ainda esperam uma palavra do líder
}

/** Visitante do encontro (ADR 0050). */
export interface VisitorDTO {
  id: string;
  name: string;
  invitedBy: string;
  note: string;
  visits: string[]; // YYYY-MM-DD, do mais novo ao mais antigo
  status: "active" | "joined" | "archived";
  contacted: boolean; // o líder já falou com ele depois da última visita
}

/** Visita do líder a um discípulo (ADR 0050). */
export interface VisitDTO {
  id: string;
  discipleId: string;
  name: string;
  date: string;
  time: string; // "" sem horário
  note: string;
}

/** Painel de visitas às casas: agenda, feitas e quem está há mais tempo sem visita. */
export interface VisitsPanel {
  upcoming: VisitDTO[]; // de hoje em diante, a mais próxima primeiro
  recent: VisitDTO[]; // antes de hoje, a mais nova primeiro
  disciples: { id: string; name: string; lastVisit: string | null; nextVisit: string | null }[]; // nunca visitado primeiro
}

/** Constância e presença do grupo nas últimas semanas (ADR 0047). */
export interface GroupTrend {
  weeks: { start: string; end: string; constancy: number; attendance: number | null }[]; // 0 a 1; null = sem encontro marcado
}

/** Pauta do próximo encontro (ADR 0045), só para o líder. */
export interface MeetingAgenda {
  meeting: GroupMeeting | null;
  rsvp: RsvpSummary | null; // quem vai ao próximo encontro (ADR 0052)
  last: { date: string; summary: string; absent: string[] } | null; // o encontro anterior, para dar continuidade
  groupPrayers: GroupPrayerDTO[]; // abertos e compartilhados com o grupo: dá para orar juntos
  leaderPrayers: GroupPrayerDTO[]; // abertos "só para o líder": para orar, não para ler no grupo
  highlights: { id: string; name: string; date: string; passage: string; reflection: string }[];
  lessons: { title: string; names: string[] }[]; // concluídas nos últimos 7 dias
  birthdays: Birthday[];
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

/** Próximo encontro do grupo, definido pelo líder (ADR 0026): um encontro avulso ou um dos fixos da semana (ADR 0049). */
export interface GroupMeeting {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  place: string;
  title?: string; // nome do encontro fixo ("Célula"); vazio ou ausente no avulso
}

/** Respostas ao "Vou" do encontro (ADR 0052): nomes dos discípulos que estão no grupo hoje. */
export interface RsvpSummary {
  date: string;
  going: string[];
  notGoing: string[];
  pending: string[];
}

/** Encontro fixo da semana (ADR 0049). */
export interface ScheduleItem {
  id: string;
  title: string;
  weekday: number; // 0 = domingo
  time: string;
  place: string;
}

/** Um dia de encontro nas próximas semanas. scheduleId null = encontro avulso. */
export interface UpcomingMeeting extends GroupMeeting {
  scheduleId: string | null;
  skipped: boolean; // o líder avisou que neste dia não vai ter
}

export interface MeetingSchedule {
  schedule: ScheduleItem[];
  upcoming: UpcomingMeeting[]; // próximas 2 semanas, com os dias cancelados
  extra: GroupMeeting | null; // encontro avulso marcado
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
  summary: string; // o que o grupo estudou e decidiu (ADR 0045)
  visitors: { id: string; name: string; present: boolean }[]; // visitantes acompanhados e os que vieram neste dia (ADR 0051)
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
