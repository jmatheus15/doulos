"use client";

import { useState } from "react";
import { Archive, CalendarCheck, Check, MessageCircle, Plus, RotateCcw, Send, Trash2, UserCheck } from "lucide-react";
import { Avatar } from "@/components/atoms/avatar";
import { EmptyState } from "@/components/atoms/empty-state";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button, buttonVariants } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { whatsappInvite, whatsappLink } from "@/lib/care";
import { addDays, dayKey, formatDay } from "@/lib/dates";
import { useToast } from "@/store/toast";
import type { VisitorDTO } from "@/types";

export const VISITOR_PAGE = 8;

type Invite = { code: string; signupUrl: string };

/** "Veio 1 vez, em Sáb., 12 de dez." / "Veio 3 vezes, a última em Sáb., 12 de dez." */
export const visitsText = (visits: string[]) =>
  visits.length === 0 ? "Nenhuma visita marcada" : visits.length === 1 ? `Veio 1 vez, em ${formatDay(visits[0])}` : `Veio ${visits.length} vezes, a última em ${formatDay(visits[0])}`;

/**
 * Visitantes do encontro (ADR 0050): quem está sendo acompanhado vem primeiro, 8 por vez;
 * quem entrou no grupo ou foi arquivado fica guardado embaixo. `meetingDate` é o dia do último encontro.
 */
export function VisitorList({ visitors, meetingDate, invite }: { visitors: VisitorDTO[]; meetingDate: string; invite: Invite | null }) {
  const [adding, setAdding] = useState(visitors.length === 0);
  const [expanded, setExpanded] = useState(false);
  const active = visitors.filter((v) => v.status === "active");
  const others = visitors.filter((v) => v.status !== "active");
  const visible = expanded ? active : active.slice(0, VISITOR_PAGE);

  return (
    <div className="grid gap-4">
      {adding ? (
        <div className="rounded-xl border bg-card p-4">
          <VisitorForm meetingDate={meetingDate} onDone={() => setAdding(false)} cancelable={visitors.length > 0} />
        </div>
      ) : (
        <Button type="button" className="justify-self-start" onClick={() => setAdding(true)}>
          <Plus aria-hidden /> Novo visitante
        </Button>
      )}

      {active.length === 0 ? (
        !adding && <EmptyState>Nenhum visitante sendo acompanhado agora.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {visible.map((v) => (
            <VisitorCard key={v.id} visitor={v} meetingDate={meetingDate} invite={invite} />
          ))}
        </ul>
      )}
      {visible.length < active.length && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setExpanded(true)}>
          Mostrar mais {active.length - visible.length}
        </Button>
      )}

      {others.length > 0 && (
        <details className="group grid gap-3">
          <summary className="cursor-pointer rounded-md text-sm pointer-coarse:py-2.5 font-medium text-primary focus-visible:outline-2 focus-visible:outline-ring">
            Entraram no grupo ou arquivados ({others.length})
          </summary>
          <ul className="mt-3 grid gap-3">
            {others.map((v) => (
              <VisitorCard key={v.id} visitor={v} meetingDate={meetingDate} invite={invite} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function VisitorForm({ meetingDate, onDone, cancelable }: { meetingDate: string; onDone: () => void; cancelable: boolean }) {
  const [name, setName] = useState("");
  const [date, setDate] = useState(meetingDate);
  const [invitedBy, setInvitedBy] = useState("");
  const [note, setNote] = useState("");
  const show = useToast((s) => s.show);
  const add = useApiMutation(() => api<VisitorDTO>("POST", "/api/leader/visitors", { name, date, invitedBy, note }), {
    onSuccess: (v) => {
      show({ message: `${v.name.split(" ")[0]} entrou na lista de visitantes.` });
      setName("");
      setInvitedBy("");
      setNote("");
      onDone();
    },
  });

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="visitor-name" label="Nome">
          <Input id="visitor-name" required minLength={2} maxLength={60} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="visitor-date" label="Veio no dia">
          <Input id="visitor-date" type="date" required min={addDays(dayKey(), -365)} max={dayKey()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field id="visitor-invited" label="Quem convidou (opcional)">
        <Input id="visitor-invited" maxLength={60} placeholder="Ex.: Ana Clara" value={invitedBy} onChange={(e) => setInvitedBy(e.target.value)} />
      </Field>
      <Field id="visitor-note" label="Anotação (opcional)" hint="Só você vê. O app não guarda telefone: o WhatsApp abre e você escolhe o contato.">
        <Textarea id="visitor-note" rows={2} maxLength={500} placeholder="Ex.: mora perto da igreja, pediu oração pelo emprego" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormMessage error={add.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={add.isPending}>Salvar visitante</SubmitButton>
        {cancelable && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

/** Um visitante e o que fazer por ele. `compact` (painel Hoje): só a mensagem e o "Já falei". */
export function VisitorCard({ visitor: v, meetingDate, invite, compact = false }: { visitor: VisitorDTO; meetingDate?: string; invite?: Invite | null; compact?: boolean }) {
  const first = v.name.split(" ")[0];
  const show = useToast((s) => s.show);
  const { removing, remove } = useUndoableDelete(`/api/leader/visitors/${v.id}`, `${first} saiu da lista de visitantes.`);
  const patch = useApiMutation((body: object) => api("PATCH", `/api/leader/visitors/${v.id}`, body));
  const came = useApiMutation(() => api("PUT", `/api/leader/visitors/${v.id}/visits`, { date: meetingDate, came: true }), {
    onSuccess: () => show({ message: `Visita de ${first} marcada.` }),
  });
  const error = patch.error ?? came.error;
  if (removing) return null;

  return (
    <li className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <Avatar name={v.name} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="font-semibold wrap-anywhere">{v.name}</p>
          <p className="text-sm text-muted-foreground">{visitsText(v.visits)}</p>
          {v.invitedBy && <p className="text-sm text-muted-foreground wrap-anywhere">Convidado por {v.invitedBy}</p>}
          {v.status === "joined" && <p className="text-sm font-medium text-leaf">Entrou no grupo</p>}
          {v.status === "archived" && <p className="text-sm text-muted-foreground">Arquivado</p>}
          {!compact && v.note && <p className="mt-1 text-sm whitespace-pre-line wrap-anywhere">{v.note}</p>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {v.status === "active" ? (
          <>
            <a
              href={whatsappLink(v.name, "visitor")}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
              aria-label={`Mandar mensagem para ${v.name} no WhatsApp`}
            >
              <MessageCircle aria-hidden /> Mensagem
            </a>
            {!v.contacted && (
              <Button type="button" size="sm" variant="secondary" disabled={patch.isPending} onClick={() => patch.mutate({ contacted: true })}>
                <Check aria-hidden /> Já falei
              </Button>
            )}
            {!compact && meetingDate && !v.visits.includes(meetingDate) && (
              <Button type="button" size="sm" variant="ghost" disabled={came.isPending} onClick={() => came.mutate()}>
                <CalendarCheck aria-hidden /> Veio em {formatDay(meetingDate)}
              </Button>
            )}
          </>
        ) : (
          <Button type="button" size="sm" variant="outline" disabled={patch.isPending} onClick={() => patch.mutate({ status: "active" })}>
            <RotateCcw aria-hidden /> Voltar a acompanhar
          </Button>
        )}
      </div>

      {!compact && (
        <details>
          <summary className="cursor-pointer rounded-md text-sm pointer-coarse:py-2.5 text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring">Mais opções</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {v.status === "active" && invite && (
              <a href={whatsappInvite(v.name, invite.code, invite.signupUrl)} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Send aria-hidden /> Convidar para o app
              </a>
            )}
            {v.status === "active" && (
              <>
                <Button type="button" size="sm" variant="outline" disabled={patch.isPending} onClick={() => patch.mutate({ status: "joined" })}>
                  <UserCheck aria-hidden /> Entrou no grupo
                </Button>
                <Button type="button" size="sm" variant="ghost" disabled={patch.isPending} onClick={() => patch.mutate({ status: "archived" })}>
                  <Archive aria-hidden /> Arquivar
                </Button>
              </>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={remove}>
              <Trash2 aria-hidden /> Apagar
            </Button>
          </div>
        </details>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error.message}
        </p>
      )}
    </li>
  );
}
