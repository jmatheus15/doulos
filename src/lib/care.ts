import { formatDay } from "@/lib/dates";
import type { CareReason } from "@/types";

/** Como cada motivo de cuidado aparece para o líder (ADR 0042): um selo curto e a frase com o porquê. */
export function reasonText(r: CareReason): { badge: string; text: string } {
  switch (r.kind) {
    case "talk":
      return { badge: "Quer conversar", text: r.note ? `Pediu para conversar: “${r.note}”` : `Pediu para conversar em ${formatDay(r.since.slice(0, 10))}` };
    case "missing":
      return {
        badge: `${r.days} dias sem devocional`,
        text: r.streak >= 7 ? `Estava firme há ${r.streak} dias seguidos e parou há ${r.days} dias` : `Está há ${r.days} dias sem devocional`,
      };
    case "new":
      return { badge: "Ainda não começou", text: `Entrou há ${r.days} dias e ainda não fez nenhum devocional` };
    case "absent":
      return { badge: "Faltou aos encontros", text: `Faltou aos ${r.meetings} últimos encontros` };
    case "prayer":
      return { badge: "Pedido sem notícia", text: `Pedido aberto há ${r.days} dias sem notícia: “${r.text}”` };
  }
}

export type MessageKind = CareReason["kind"] | "birthday" | "answered";

const MESSAGES: Record<MessageKind, (first: string) => string> = {
  talk: (n) => `Oi, ${n}! Vi que você quer conversar. Quando fica bom para você?`,
  missing: (n) => `Oi, ${n}! Senti sua falta no devocional esses dias. Como você está? Posso orar por algo?`,
  new: (n) => `Oi, ${n}! Que alegria ter você no grupo. Quer ajuda para começar o devocional? É só ler um trecho da Bíblia e contar no app o que Deus falou com você.`,
  absent: (n) => `Oi, ${n}! Sentimos sua falta nos últimos encontros. Está tudo bem? Vai ser muito bom te ver no próximo.`,
  prayer: (n) => `Oi, ${n}! Continuo orando pelo seu pedido. Como estão as coisas?`,
  birthday: (n) => `Feliz aniversário, ${n}! Que Deus te abençoe muito neste novo ano de vida. Estou orando por você!`,
  answered: (n) => `${n}, que notícia linda! Glória a Deus pela resposta!`,
};

/** Mensagem pronta no WhatsApp; o líder escolhe o contato (o app não guarda telefones, ADR 0025). */
export const whatsappLink = (name: string, kind: MessageKind = "missing") =>
  `https://wa.me/?text=${encodeURIComponent(MESSAGES[kind](name.split(" ")[0]))}`;

/** Respostas rápidas para reflexões (ADR 0041): um toque preenche, o líder ainda pode editar. */
export const QUICK_REPLIES = [
  "Amém! Que bom ver você crescendo.",
  "Que palavra forte! Obrigado por compartilhar.",
  "Vamos conversar sobre isso no encontro?",
  "Estou orando por você nisso.",
];
