import { z } from "zod";
import { ValidationError } from "@/lib/errors";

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

export const profileSchema = z.object({ name });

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

export const amenSchema = z.object({ amen: z.boolean({ error: "Informe amen como true ou false" }) });

export const answeredSchema = z.object({ answered: z.boolean({ error: "Informe answered como true ou false" }) });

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
