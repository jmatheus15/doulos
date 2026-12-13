import { createHash } from "node:crypto";
import { connectDB } from "@/lib/db";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { clientErrorSchema, parse } from "@/lib/validation";
import { ErrorLog } from "@/models/ErrorLog";

/** No máximo um e-mail por erro a cada 24 h, e no máximo este total de e-mails de erro por dia. */
export const ALERTS_PER_DAY = 10;
/** Erros diferentes guardados por dia; além disso, só conta no log da Vercel (protege o banco de enxurrada). */
export const MAX_NEW_PER_DAY = 200;

const DAY = 86_400_000;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * Registra um erro inesperado e avisa por e-mail (ADR 0035). Nunca lança: monitorar não pode derrubar a resposta.
 * Guarda só mensagem e rota: nada de corpo, cabeçalho ou cookie da requisição.
 */
export async function reportError(error: unknown, at: { source: "server" | "client"; where: string }) {
  // com o banco fora do ar, não segura a resposta de erro esperando por ele
  await Promise.race([record(error, at), new Promise((r) => setTimeout(r, REPORT_TIMEOUT_MS))]);
}

const REPORT_TIMEOUT_MS = 5000;

async function record(error: unknown, { source, where }: { source: "server" | "client"; where: string }) {
  try {
    const message = clip(error instanceof Error ? error.message || error.name : String(error), 500);
    const path = clip(where.split("?")[0] || "/", 200);
    const fingerprint = createHash("sha256").update(`${source}|${path}|${message}`).digest("hex");
    const now = new Date();
    await connectDB();

    const known = await ErrorLog.findOneAndUpdate({ fingerprint }, { $inc: { count: 1 }, $set: { lastSeen: now } }, { returnDocument: "after" }).lean();
    if (!known && (await ErrorLog.countDocuments({ firstSeen: { $gte: new Date(now.getTime() - DAY) } })) >= MAX_NEW_PER_DAY) return;
    const log = known ?? (await ErrorLog.create({ fingerprint, source, where: path, message, firstSeen: now, lastSeen: now })).toObject();

    const alertDue = !log.alertedAt || now.getTime() - log.alertedAt.getTime() >= DAY;
    if (!alertDue || !mailConfigured()) return;
    if ((await ErrorLog.countDocuments({ alertedAt: { $gte: new Date(now.getTime() - DAY) } })) >= ALERTS_PER_DAY) return;
    // marca antes de enviar: dois erros iguais ao mesmo tempo não mandam dois e-mails
    const claimed = await ErrorLog.updateOne({ fingerprint, alertedAt: log.alertedAt ?? null }, { $set: { alertedAt: now } });
    if (!claimed.modifiedCount) return;
    await sendMail({
      to: process.env.ALERT_EMAIL || process.env.GMAIL_USER!,
      subject: `[Doulos] Erro: ${clip(message, 80)}`,
      text: [
        `Aconteceu um erro inesperado no Doulos (${siteUrl()}).`,
        ``,
        `Mensagem: ${message}`,
        `Onde: ${path} (${source === "server" ? "servidor" : "navegador"})`,
        `Vezes: ${log.count}, desde ${log.firstSeen.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
        ``,
        `Os detalhes completos estão nos logs da Vercel (Project > Logs). Você recebe no máximo um e-mail por dia sobre este mesmo erro.`,
      ].join("\n"),
    });
  } catch (e) {
    console.error("Falha ao registrar erro", e);
  }
}

/** Erro que o navegador de quem está logado relatou (tela "Algo deu errado"). */
export async function reportClientError(input: unknown): Promise<void> {
  const { message, path, digest } = parse(clientErrorSchema, input);
  // com digest, o erro veio do servidor e já foi registrado lá (instrumentation.ts)
  if (!digest) await reportError(new Error(message), { source: "client", where: path });
}
