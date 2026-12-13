import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { journeyLabel } from "@/lib/journey";
import { groupTrail } from "@/lib/services/trail";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { Note } from "@/models/Note";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import { Visitor } from "@/models/Visitor";

/** Tudo o que a pessoa escreveu no Doulos (ADR 0030): direito de acesso e portabilidade da LGPD. */
export async function collectMyData(userId: string) {
  await connectDB();
  const user = await User.findById(userId).select("name email role createdAt leader birthDate journey").lean();
  if (!user) throw new NotFoundError("Conta não encontrada");
  const leader = user.role === "leader";
  const [devotionals, prayers, lessons, notes, trail, visitors, visits] = await Promise.all([
    Devotional.find({ user: userId }).sort({ date: 1 }).select("date passage reflection private reply amen").lean(),
    Prayer.find({ user: userId }).sort({ createdAt: 1 }).select("text visibility answered answeredAt createdAt updates").lean(),
    LessonProgress.find({ user: userId }).sort({ completedAt: 1 }).select("lesson answer completedAt").lean(),
    user.role === "leader" ? Note.find({ leader: userId }).sort({ createdAt: 1 }).populate<{ disciple: { name: string } | null }>("disciple", "name").lean() : [],
    groupTrail(user.role === "leader" ? userId : user.leader ? String(user.leader) : null),
    // Visitantes e visitas (ADR 0050): o que o líder registrou
    leader ? Visitor.find({ leader: userId }).sort({ createdAt: 1 }).select("name invitedBy note visits status").lean() : [],
    leader ? Visit.find({ leader: userId }).sort({ date: 1 }).populate<{ disciple: { name: string } | null }>("disciple", "name").lean() : [],
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: { name: user.name, email: user.email, role: user.role, createdAt: user.createdAt?.toISOString() ?? null, birthDate: user.birthDate ?? null },
    // Etapas marcadas pelo líder (ADR 0044): são sobre a pessoa, então saem com os dados dela
    journey: (user.journey ?? []).map((j) => ({ step: journeyLabel(j.step), date: j.date })),
    devotionals: devotionals.map((d) => ({ date: d.date, passage: d.passage ?? "", reflection: d.reflection, private: !!d.private, leaderReply: d.reply ?? "", leaderAmen: !!d.amen })),
    prayers: prayers.map((p) => ({
      text: p.text,
      visibility: p.visibility === "group" ? "group" : "leader",
      answered: p.answered,
      createdAt: p.createdAt.toISOString(),
      answeredAt: p.answeredAt?.toISOString() ?? null,
      updates: (p.updates ?? []).map((u) => ({ text: u.text, createdAt: u.createdAt.toISOString() })),
    })),
    trail: lessons.map((l) => {
      const lesson = trail.lessons.find((t) => t.slug === l.lesson); // lição nova que o líder tirou da trilha: sem título
      return { lesson: lesson?.title ?? "Lição removida da trilha", stage: lesson?.stage.title ?? "", question: lesson?.question ?? "", answer: l.answer, completedAt: l.completedAt.toISOString() };
    }),
    notes: notes.map((n) => ({ disciple: n.disciple?.name ?? "", text: n.text, createdAt: n.createdAt.toISOString(), followUpOn: n.followUpOn ?? null })),
    visitors: visitors.map((v) => ({ name: v.name, invitedBy: v.invitedBy ?? "", note: v.note ?? "", visits: [...(v.visits ?? [])].sort(), status: v.status ?? "active" })),
    visits: visits.map((v) => ({ disciple: v.disciple?.name ?? "", date: v.date, time: v.time ?? "", note: v.note ?? "" })),
  };
}

type MyData = Awaited<ReturnType<typeof collectMyData>>;

const longDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

/** Versão para ler: texto simples, abre em qualquer celular ou editor. */
export function toText(d: MyData) {
  const out = [`# Meus dados no Doulos`, ``, `Exportado em ${longDate(d.exportedAt)}.`, ``, `- Nome: ${d.account.name}`, `- E-mail: ${d.account.email}`, ``];
  if (d.account.birthDate) out.splice(-1, 0, `- Data de nascimento: ${longDate(d.account.birthDate)}`);
  if (d.journey.length) out.push(`## Minha jornada`, ``, ...d.journey.map((j) => `- ${longDate(j.date)}: ${j.step}`), ``);
  out.push(`## Diário (${d.devotionals.length} ${d.devotionals.length === 1 ? "devocional" : "devocionais"})`, ``);
  for (const v of d.devotionals) {
    out.push(`### ${longDate(v.date)}${v.passage ? `, ${v.passage}` : ""}`, ``, v.reflection, ``);
    if (v.private) out.push(`_Reflexão guardada só para mim._`, ``);
    if (v.leaderReply) out.push(`**Resposta do líder:** ${v.leaderReply}`, ``);
    if (v.leaderAmen) out.push(`**O líder disse amém.**`, ``);
  }
  out.push(`## Pedidos de oração (${d.prayers.length})`, ``);
  for (const p of d.prayers) {
    out.push(`- ${longDate(p.createdAt)}: ${p.text} (${p.visibility === "group" ? "todo o grupo" : "só o líder"})${p.answered ? ". Deus respondeu!" : ""}`);
    for (const u of p.updates) out.push(`  - Atualização em ${longDate(u.createdAt)}: ${u.text}`);
  }
  out.push(``, `## Trilha de discipulado (${d.trail.length} ${d.trail.length === 1 ? "lição" : "lições"})`, ``);
  for (const t of d.trail) out.push(`### ${t.lesson} (${t.stage})`, ``, `_${t.question}_`, ``, t.answer, ``);
  if (d.notes.length) {
    out.push(`## Minhas anotações sobre o grupo (${d.notes.length})`, ``);
    for (const n of d.notes) out.push(`### ${n.disciple}, ${longDate(n.createdAt)}`, ``, n.text, ``);
  }
  if (d.visitors.length) {
    out.push(`## Visitantes do encontro (${d.visitors.length})`, ``);
    for (const v of d.visitors) {
      out.push(`- ${v.name}${v.invitedBy ? `, convidado por ${v.invitedBy}` : ""}: veio ${v.visits.map(longDate).join(", ")}`);
      if (v.note) out.push(`  - ${v.note}`);
    }
    out.push(``);
  }
  if (d.visits.length) {
    out.push(`## Minhas visitas (${d.visits.length})`, ``);
    for (const v of d.visits) out.push(`- ${longDate(v.date)}${v.time ? `, às ${v.time}` : ""}: ${v.disciple}${v.note ? `. ${v.note}` : ""}`);
    out.push(``);
  }
  return out.join("\n");
}

/** O arquivo para baixar: texto (padrão) ou JSON (portabilidade). */
export async function exportMyData(userId: string, format: string | null) {
  const data = await collectMyData(userId);
  const json = format === "json";
  const body = json ? JSON.stringify(data, null, 2) : toText(data);
  return new Response(body, {
    headers: {
      "content-type": json ? "application/json; charset=utf-8" : "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="doulos-meus-dados-${dayKey()}.${json ? "json" : "txt"}"`,
      "cache-control": "no-store", // dado pessoal: nada de cache no caminho
    },
  });
}
