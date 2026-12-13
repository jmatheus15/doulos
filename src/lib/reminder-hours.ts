/**
 * Horas (em Brasília) em que o lembrete diário pode chegar (ADR 0053). Cada uma tem um cron diário em vercel.json:
 * o plano gratuito da Vercel aceita até 100 crons, cada um uma vez por dia, disparando em algum momento daquela hora.
 */
export const REMINDER_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22] as const;
export const DEFAULT_REMINDER_HOUR = 20;
