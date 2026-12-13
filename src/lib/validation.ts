import { z } from "zod";
import { BOOK_NAMES, type Book } from "@/lib/bible";
import { addDays, dayKey } from "@/lib/dates";
import { JOURNEY_STEPS } from "@/lib/journey";
import { ValidationError } from "@/lib/errors";
import { TRAIL } from "@/lib/trail";

// Mensagens padrão do Zod em português (campos sem mensagem própria, ex.: chamadas diretas à API)
z.config(z.locales.ptBR());

// Só aceita strings: objetos como { "$ne": null } (injeção NoSQL) são rejeitados aqui.
const email = z
  .string({ error: "E-mail inválido" })
  .trim()
  .toLowerCase()
  .max(120, "E-mail muito longo")
  .pipe(z.email({ error: "E-mail inválido" }));

const name = z.string({ error: "Informe o nome" }).trim().min(2, "Nome muito curto").max(60, "Nome muito longo");

// Regras de senha nova num lugar só (cadastro e troca de senha)
const newPassword = z
  .string({ error: "Informe a senha" })
  .min(8, "A senha precisa de pelo menos 8 caracteres")
  .max(72, "Senha muito longa")
  .regex(/[A-Za-z]/, "A senha precisa de letras")
  .regex(/\d/, "A senha precisa de números");

// Data real no formato YYYY-MM-DD (2026-02-30 não passa)
const isoDate = z
  .string({ error: "Informe a data" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), "Data inválida");

const inviteCode = z.string({ error: "Informe o código de convite" }).trim().toUpperCase().max(12, "Código de convite inválido");

export const registerSchema = z
  .object({
    name,
    email,
    password: newPassword,
    role: z.enum(["leader", "disciple"], { error: "Perfil inválido" }),
    inviteCode: inviteCode.optional(),
  })
  .refine((d) => d.role === "leader" || !!d.inviteCode, {
    message: "Informe o código de convite do seu líder",
    path: ["inviteCode"],
  });

export const profileSchema = z
  .object({
    name: name.optional(),
    emailReminders: z.boolean({ error: "Informe emailReminders como true ou false" }).optional(),
    onboarded: z.literal(true, { error: "Informe onboarded como true" }).optional(), // boas-vindas vistas (ADR 0030)
    // Data de nascimento (ADR 0043): "" apaga
    birthDate: z
      .union([z.literal(""), isoDate.refine((d) => d >= "1900-01-01" && d <= dayKey(), "Data de nascimento inválida")], { error: "Data de nascimento inválida" })
      .optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), { message: "Nada para alterar" });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string({ error: "Link inválido ou expirado" }).regex(/^[A-Za-z0-9_-]{43}$/, "Link inválido ou expirado"),
  password: newPassword,
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string({ error: "Informe a senha atual" }).min(1, "Informe a senha atual").max(200),
  newPassword,
});

/** Ações destrutivas pedem a senha de novo: uma sessão esquecida aberta não basta para apagar a conta. */
export const confirmPasswordSchema = z.object({
  password: z.string({ error: "Confirme com a sua senha" }).min(1, "Confirme com a sua senha").max(200),
});

export const joinGroupSchema = z.object({ inviteCode: inviteCode.min(1, "Informe o código de convite") });

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const devotionalSchema = z.object({
  done: z.literal(true, { error: "Marque que você fez o devocional" }),
  passage: z.string({ error: "Passagem inválida" }).trim().max(120, "Passagem muito longa").default(""),
  reflection: z
    .string({ error: "Conte o que Deus falou com você" })
    .trim()
    .min(10, "Conte com um pouco mais de detalhe o que Deus falou com você")
    .max(5000, "Texto muito longo (máx. 5000 caracteres)"),
  private: z.boolean({ error: "Informe se a reflexão é privada" }).default(false),
});

export const replySchema = z.object({
  reply: z.string({ error: "Escreva a resposta" }).trim().min(1, "Escreva a resposta").max(500, "Resposta muito longa (máx. 500)"),
});

export const prayerSchema = z.object({
  text: z.string({ error: "Escreva o pedido" }).trim().min(3, "Pedido muito curto").max(500, "Pedido muito longo"),
  visibility: z.enum(["group", "leader"], { error: "Escolha quem vê o pedido" }).default("leader"),
});

/** Leitura do grupo: uma passagem livre ou um livro inteiro, um capítulo por dia (ADR 0021 e 0029). */
export const readingSchema = z
  .object({
    passage: z.string({ error: "Informe a passagem" }).trim().min(2, "Informe a passagem").max(120, "Passagem muito longa").optional(),
    book: z.enum(BOOK_NAMES as [Book, ...Book[]], { error: "Escolha um livro da Bíblia" }).optional(),
    note: z.string({ error: "Recado inválido" }).trim().max(300, "Recado muito longo (máx. 300)").default(""),
  })
  .refine((d) => !!d.passage !== !!d.book, { message: "Informe a passagem ou escolha um livro", path: ["passage"] });

export const noteSchema = z.object({
  text: z.string({ error: "Escreva a anotação" }).trim().min(1, "Escreva a anotação").max(2000, "Anotação muito longa (máx. 2000)"),
  // Próximo passo (ADR 0043): voltar a falar nesse dia, de hoje até um ano
  followUpOn: isoDate.refine((d) => d >= dayKey() && d <= addDays(dayKey(), 365), "Escolha uma data entre hoje e daqui a um ano").optional(),
});

export const notePatchSchema = z.object({ done: z.boolean({ error: "Informe done como true ou false" }) });

/** "Quero conversar" (ADR 0042): o recado é opcional e curto. */
export const talkRequestSchema = z.object({
  note: z.string({ error: "Recado inválido" }).trim().max(300, "Recado muito longo (máx. 300)").default(""),
});

const objectId = z.string({ error: "Item inválido" }).regex(/^[a-f0-9]{24}$/, "Item inválido");

/** Tirar da caixa "Para responder" (ADR 0041): um item ou tudo de uma vez. */
export const inboxSeenSchema = z.union(
  [z.object({ all: z.literal(true) }), z.object({ kind: z.enum(["devotional", "prayer", "lesson"], { error: "Tipo inválido" }), id: objectId })],
  { error: "Informe o item (kind e id) ou all: true" },
);

export const highlightSchema = z.object({ highlight: z.boolean({ error: "Informe highlight como true ou false" }) });

/** Etapa da jornada do discípulo (ADR 0044): "" tira a etapa. */
export const journeySchema = z.object({
  step: z.enum(JOURNEY_STEPS.map((s) => s.id) as [string, ...string[]], { error: "Etapa inválida" }),
  date: z.union([z.literal(""), isoDate.refine((d) => d >= "1900-01-01" && d <= dayKey(), "Escolha uma data até hoje")], { error: "Data inválida" }),
});

export const prayingSchema = z.object({ praying: z.boolean({ error: "Informe praying como true ou false" }) });

export const meetingSchema = z.object({
  date: isoDate.refine((d) => d >= dayKey(), "Escolha uma data a partir de hoje"),
  time: z.string({ error: "Informe o horário" }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido"),
  place: z.string({ error: "Informe o local" }).trim().min(2, "Informe o local").max(120, "Local muito longo"),
});

export const lessonAnswerSchema = z.object({
  answer: z.string({ error: "Responda a pergunta da lição" }).trim().min(3, "Responda a pergunta da lição").max(2000, "Resposta muito longa (máx. 2000)"),
});

// Lição da trilha escrita pelo líder (ADR 0033). O texto chega em parágrafos.
export const trailLessonSchema = z.object({
  title: z.string({ error: "Informe o título" }).trim().min(3, "Título muito curto").max(80, "Título muito longo (máx. 80)"),
  passage: z.string({ error: "Passagem inválida" }).trim().max(80, "Passagem muito longa (máx. 80)").default(""),
  text: z
    .array(z.string({ error: "Texto inválido" }).trim().max(2000, "Parágrafo muito longo (máx. 2000)"), { error: "Escreva o texto da lição" })
    .transform((list) => list.filter(Boolean))
    .refine((list) => list.length >= 1, "Escreva o texto da lição")
    .refine((list) => list.length <= 8, "No máximo 8 parágrafos"),
  question: z.string({ error: "Escreva a pergunta" }).trim().min(5, "Escreva a pergunta").max(300, "Pergunta muito longa (máx. 300)"),
});

export const newTrailLessonSchema = trailLessonSchema.extend({
  stage: z.enum(TRAIL.map((s) => s.id) as [string, ...string[]], { error: "Escolha a etapa" }),
});

export const attendanceSchema = z.object({
  date: isoDate.refine((d) => d <= dayKey(), "A presença é marcada no dia do encontro ou depois"),
  present: z
    .array(z.string({ error: "Lista de presença inválida" }).regex(/^[a-f0-9]{24}$/, "Lista de presença inválida"), { error: "Lista de presença inválida" })
    .max(200, "Lista de presença inválida"),
  // O que o grupo estudou e decidiu (ADR 0045)
  summary: z.string({ error: "Registro inválido" }).trim().max(2000, "Registro muito longo (máx. 2000)").optional(),
});

export const prayerUpdateSchema = z.object({
  text: z.string({ error: "Escreva a atualização" }).trim().min(3, "Escreva a atualização").max(500, "Atualização muito longa (máx. 500)"),
});

export const monthSchema = z.object({
  month: z.string({ error: "Mês inválido" }).regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido (use AAAA-MM)"),
});

export const clientErrorSchema = z.object({
  message: z.string({ error: "Informe a mensagem" }).trim().min(1, "Informe a mensagem").max(500, "Mensagem muito longa"),
  path: z.string({ error: "Informe o caminho" }).max(200, "Caminho muito longo").regex(/^\//, "Caminho inválido"),
  digest: z.string().max(100).optional(),
});

export const amenSchema = z.object({ amen: z.boolean({ error: "Informe amen como true ou false" }) });

export const answeredSchema = z.object({ answered: z.boolean({ error: "Informe answered como true ou false" }) });

// O servidor faz POST no endpoint de push: só serviços de push conhecidos, senão um endpoint
// inventado viraria SSRF (o cron chamando endereços internos). ADR 0019.
const PUSH_HOSTS = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"];
const PUSH_HOST_SUFFIXES = [".notify.windows.com"];

export function isPushEndpoint(url: string) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (PUSH_HOSTS.includes(hostname) || PUSH_HOST_SUFFIXES.some((s) => hostname.endsWith(s)));
  } catch {
    return false;
  }
}

const base64url = (max: number) => z.string().max(max).regex(/^[A-Za-z0-9_-]+=*$/, "Chave de notificação inválida");
const endpoint = z.string({ error: "Inscrição de notificação inválida" }).max(1000).refine(isPushEndpoint, "Serviço de notificação não suportado");

export const pushSubscriptionSchema = z.object({
  endpoint,
  keys: z.object({ p256dh: base64url(200), auth: base64url(100) }, { error: "Inscrição de notificação inválida" }),
});

export const pushUnsubscribeSchema = z.object({ endpoint: z.string({ error: "Informe o endpoint" }).max(1000) });

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Dados inválidos";
}

/** Valida a entrada externa ou lança ValidationError com a primeira mensagem (um ponto só para todos os services). */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const rootIssue = result.error.issues[0]?.path.length === 0; // corpo nulo, array, texto…
  throw new ValidationError(rootIssue ? "Envie um objeto JSON com os campos esperados" : firstError(result.error));
}
