import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { AppError, ValidationError } from "@/lib/errors";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { BCRYPT_ROUNDS } from "@/lib/services/users";
import { forgotPasswordSchema, parse, resetPasswordSchema } from "@/lib/validation";
import { User } from "@/models/User";

export const RESET_VALID_MINUTES = 60;
export const RESET_COOLDOWN_MINUTES = 2;

const sha256 = (token: string) => createHash("sha256").update(token).digest("hex");

/**
 * Manda o link de nova senha (ADR 0022). A resposta é sempre a mesma, exista ou não a conta (enumeração).
 * Um pedido a cada 2 minutos por conta, para ninguém usar o app para lotar a caixa de alguém.
 */
export async function requestPasswordReset(input: unknown): Promise<void> {
  const { email } = parse(forgotPasswordSchema, input);
  if (!mailConfigured()) throw new AppError("O envio de e-mail ainda não está disponível. Peça ajuda ao seu líder.", 503, "email_not_configured");
  await connectDB();
  const user = await User.findOne({ email }).select("name email resetRequestedAt").lean();
  if (!user) return;
  if (user.resetRequestedAt && Date.now() - user.resetRequestedAt.getTime() < RESET_COOLDOWN_MINUTES * 60_000) return;

  const token = randomBytes(32).toString("base64url"); // 43 caracteres
  await User.updateOne(
    { _id: user._id },
    { $set: { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + RESET_VALID_MINUTES * 60_000), resetRequestedAt: new Date() } },
  );
  try {
    await sendMail({
      to: user.email,
      subject: "Doulos: crie uma nova senha",
      text: [
        `Olá, ${user.name}!`,
        "",
        "Recebemos um pedido para criar uma nova senha no Doulos. Use o link abaixo (vale por 1 hora e só uma vez):",
        `${siteUrl()}/redefinir-senha?token=${token}`,
        "",
        "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
      ].join("\n"),
    });
  } catch (error) {
    // Mesma resposta de sempre (um 500 só para contas existentes revelaria quem tem conta); libera um novo pedido
    console.error("Falha ao enviar o e-mail de nova senha", error);
    await User.updateOne({ _id: user._id }, { $unset: { resetRequestedAt: 1, resetTokenHash: 1, resetTokenExpires: 1 } });
  }
}

/** Troca a senha com o token do e-mail. O token vale uma vez; também desbloqueia a conta. */
export async function resetPassword(input: unknown): Promise<void> {
  const { token, password } = parse(resetPasswordSchema, input);
  await connectDB();
  const res = await User.updateOne(
    { resetTokenHash: sha256(token), resetTokenExpires: { $gt: new Date() } },
    {
      $set: { password: await bcrypt.hash(password, BCRYPT_ROUNDS), failedLogins: 0 },
      $inc: { sessionVersion: 1 }, // quem roubou a senha perde a sessão (ADR 0026)
      $unset: { resetTokenHash: 1, resetTokenExpires: 1, lockUntil: 1 },
    },
  );
  if (res.modifiedCount !== 1) throw new ValidationError("Link inválido ou expirado. Peça um novo.");
}
