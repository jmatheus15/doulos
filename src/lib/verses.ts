// Versículos curtos (Almeida). Um por dia, rotacionando pelo dia do ano.
export const verses = [
  { ref: "Salmos 119:105", text: "Lâmpada para os meus pés é tua palavra, e luz para o meu caminho." },
  { ref: "Josué 1:8", text: "Não se aparte da tua boca o livro desta lei; antes medita nele dia e noite." },
  { ref: "Mateus 4:4", text: "Nem só de pão viverá o homem, mas de toda a palavra que sai da boca de Deus." },
  { ref: "Lamentações 3:22-23", text: "As suas misericórdias não têm fim; novas são cada manhã." },
  { ref: "Tiago 4:8", text: "Chegai-vos a Deus, e ele se chegará a vós." },
  { ref: "Salmos 46:10", text: "Aquietai-vos, e sabei que eu sou Deus." },
  { ref: "João 15:5", text: "Eu sou a videira, vós as varas; sem mim nada podeis fazer." },
  { ref: "Isaías 40:31", text: "Os que esperam no Senhor renovarão as forças." },
  { ref: "Filipenses 4:13", text: "Posso todas as coisas naquele que me fortalece." },
  { ref: "Mateus 6:33", text: "Buscai primeiro o reino de Deus, e a sua justiça." },
];

export function verseOfDay(key: string) {
  const start = Date.UTC(Number(key.slice(0, 4)), 0, 1);
  const day = Math.floor((Date.parse(`${key}T00:00:00Z`) - start) / 86_400_000);
  return verses[day % verses.length];
}
