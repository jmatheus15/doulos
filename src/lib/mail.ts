import nodemailer, { type Transporter } from "nodemailer";
import { AppError } from "@/lib/errors";

/** Endereço público do app para os links dos e-mails. Nunca vem do cabeçalho Host (envenenamento do link de senha). */
export const siteUrl = () => (process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const mailConfigured = () => !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

let transport: Transporter | undefined;

/**
 * Envia um e-mail de texto pelo Gmail (ADR 0022): sem domínio próprio, uma conta Gmail com "senha de app".
 * Só texto, sem HTML: o conteúdo do usuário não vira marcação no e-mail.
 */
export async function sendMail({ to, subject, text }: { to: string; subject: string; text: string }) {
  if (!mailConfigured()) throw new AppError("O envio de e-mail ainda não está disponível. Peça ajuda ao seu líder.", 503, "email_not_configured");
  transport ??= nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s/g, "") }, // o Google mostra a senha de app com espaços
  });
  await transport.sendMail({ from: `Doulos <${process.env.GMAIL_USER}>`, to, subject, text });
}
