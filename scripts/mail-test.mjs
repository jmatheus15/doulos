// Manda um e-mail de teste com as variáveis do .env.local (docs/email.md).
// Uso: npm run mail:test -- destinatario@exemplo.com   (sem destinatário, manda para a própria conta Gmail)
import nodemailer from "nodemailer";

const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
  console.error("Faltam GMAIL_USER e GMAIL_APP_PASSWORD no .env.local. Veja docs/email.md.");
  process.exit(1);
}
const to = process.argv[2] || GMAIL_USER;
const transport = nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s/g, "") } });

try {
  await transport.verify();
  await transport.sendMail({
    from: `Doulos <${GMAIL_USER}>`,
    to,
    subject: "Doulos: e-mail de teste",
    text: "Se você está lendo isto, o envio de e-mail do Doulos está funcionando.",
  });
  console.log(`Enviado para ${to}. Confira a caixa de entrada (e o spam).`);
} catch (e) {
  console.error(
    e.code === "EAUTH"
      ? "O Gmail recusou o login. Confira o GMAIL_USER e gere uma nova senha de app (a verificação em duas etapas precisa estar ligada)."
      : `Não deu para enviar: ${e.message}`,
  );
  process.exit(1);
}
