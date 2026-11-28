import { z } from "zod";

// Só aceita strings: objetos como { "$ne": null } (injeção NoSQL) são rejeitados aqui.
const email = z
  .string({ error: "E-mail inválido" })
  .trim()
  .toLowerCase()
  .max(120, "E-mail muito longo")
  .pipe(z.email({ error: "E-mail inválido" }));

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Nome muito curto").max(60, "Nome muito longo"),
    email,
    password: z
      .string()
      .min(8, "A senha precisa de pelo menos 8 caracteres")
      .max(72, "Senha muito longa")
      .regex(/[A-Za-z]/, "A senha precisa de letras")
      .regex(/\d/, "A senha precisa de números"),
    role: z.enum(["leader", "disciple"], { error: "Perfil inválido" }),
    inviteCode: z.string().trim().toUpperCase().max(12).optional(),
  })
  .refine((d) => d.role === "leader" || !!d.inviteCode, {
    message: "Informe o código de convite do seu líder",
    path: ["inviteCode"],
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const devotionalSchema = z.object({
  done: z.literal("on", { error: "Marque que você fez o devocional" }),
  passage: z.string().trim().max(120, "Passagem muito longa").default(""),
  reflection: z
    .string({ error: "Conte o que Deus falou com você" })
    .trim()
    .min(10, "Conte com um pouco mais de detalhe o que Deus falou com você")
    .max(5000, "Texto muito longo (máx. 5000 caracteres)"),
  private: z
    .literal("on")
    .optional()
    .transform((v) => v === "on"),
});

export const replySchema = z.object({
  reply: z.string({ error: "Escreva a resposta" }).trim().min(1, "Escreva a resposta").max(500, "Resposta muito longa (máx. 500)"),
});

export const prayerSchema = z.object({
  text: z.string({ error: "Escreva o pedido" }).trim().min(3, "Pedido muito curto").max(500, "Pedido muito longo"),
  visibility: z.enum(["group", "leader"], { error: "Escolha quem vê o pedido" }).default("leader"),
});

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Dados inválidos";
}
