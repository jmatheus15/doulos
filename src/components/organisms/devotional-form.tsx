"use client";

import { useState } from "react";
import { BookOpen, Check, Flame, HandHeart, Lock, Pencil } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Input } from "@/components/atoms/ui/input";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { DraftNotice } from "@/components/molecules/draft-notice";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useDraft } from "@/hooks/use-draft";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { DevotionalDTO } from "@/types";

/** Painel de hoje: resumo quando já foi feito, formulário quando não (ou ao editar). `draftKey`: usuário + dia (ADR 0037). */
export function DevotionalForm({ today, draftKey, suggestedPassage = "" }: { today: DevotionalDTO | null; draftKey: string; suggestedPassage?: string }) {
  const [editing, setEditing] = useState(!today);
  const [done, setDone] = useState(!!today);
  // Campos controlados: o React 19 limpa campos não controlados após o envio, e um erro apagaria o texto.
  // A reflexão também fica guardada no aparelho até ser salva.
  const draft = useDraft(draftKey, today?.reflection ?? "");
  const reflection = draft.value;
  const [passage, setPassage] = useState(today?.passage ?? suggestedPassage); // sugere a leitura do grupo
  const [isPrivate, setIsPrivate] = useState(!!today?.private);
  // Depois de salvar, volta para o resumo
  const save = useApiMutation(() => api<DevotionalDTO>("PUT", "/api/devotionals/today", { done, passage, reflection, private: isPrivate }), {
    onSuccess: () => {
      draft.clear();
      setEditing(false);
    },
  });

  if (today && !editing) {
    return (
      <div className="grid gap-4 rounded-2xl bg-leaf-soft p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-full bg-leaf text-white">
            <Check className="size-5" aria-hidden />
          </span>
          <div className="flex-1">
            <p className="font-semibold">Devocional de hoje feito</p>
            {today.passage && (
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <BookOpen className="size-3.5" aria-hidden /> {today.passage}
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil aria-hidden /> Editar
          </Button>
        </div>
        <p className="font-serif text-[1.0625rem] leading-relaxed whitespace-pre-line wrap-anywhere">{today.reflection}</p>
        {today.private && (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Lock className="size-3.5" aria-hidden /> Só você lê esta reflexão. Seu líder vê apenas que você fez.
          </p>
        )}
        {(today.reply || today.amen) && (
          <div className="rounded-lg bg-background p-3 text-sm">
            {today.amen && (
              <p className="flex items-center gap-1.5 font-medium text-primary">
                <HandHeart className="size-4" aria-hidden /> Seu líder disse amém
              </p>
            )}
            {today.reply && <p className={today.amen ? "mt-1.5" : ""}>{today.reply}</p>}
          </div>
        )}
        <FormMessage success={save.isSuccess ? "Devocional registrado. Glória a Deus!" : null} />
      </div>
    );
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      {/* O check do dia é a chama: acende quando a pessoa marca que fez */}
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={() => setDone(!done)}
        className={cn(
          "group flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          done ? "border-flame bg-flame-soft" : "border-dashed border-input bg-card hover:border-flame/60",
        )}
      >
        <span
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full transition-all duration-300 motion-safe:group-active:scale-95",
            done ? "bg-flame text-white shadow-[0_0_0_6px_var(--flame-soft)]" : "bg-muted text-muted-foreground",
          )}
        >
          <Flame className={cn("size-7 transition-transform duration-300", done && "motion-safe:scale-110")} aria-hidden />
        </span>
        <span>
          <span className="block text-lg font-semibold">{done ? "Fiz meu devocional hoje" : "Marque quando terminar seu devocional"}</span>
          <span className="block text-sm text-muted-foreground">{done ? "Agora conte o que Deus falou com você." : "Toque aqui depois de ler e orar."}</span>
        </span>
      </button>

      <div className="grid gap-2">
        <Label htmlFor="reflection" className="text-base">
          O que Deus falou com você?
        </Label>
        <Textarea
          id="reflection"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          placeholder="O que você aprendeu, sentiu ou decidiu a partir da leitura…"
          value={reflection}
          onChange={(e) => draft.setValue(e.target.value)}
          className="font-serif text-[1.0625rem] leading-relaxed"
        />
        <p className="text-right text-xs text-muted-foreground tabular-nums">{reflection.length} de 5000</p>
        {draft.restored && <DraftNotice onDiscard={draft.discard} />}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="passage">Passagem lida (opcional)</Label>
        <Input id="passage" placeholder="Ex.: João 15:1-11" maxLength={120} value={passage} onChange={(e) => setPassage(e.target.value)} />
      </div>

      <Label className="cursor-pointer items-start gap-3 rounded-lg bg-muted p-3 font-normal">
        <Checkbox checked={isPrivate} onCheckedChange={setIsPrivate} className="mt-0.5" />
        <span>
          <span className="block font-medium">Guardar só para mim</span>
          <span className="block text-sm text-muted-foreground">Seu líder verá que você fez o devocional, mas não o texto.</span>
        </span>
      </Label>

      <FormMessage error={save.error} />
      <div className="flex gap-2">
        <SubmitButton disabled={!done} pending={save.isPending} size="lg" className="flex-1" pendingText="Salvando…">
          {today ? "Salvar alterações" : "Registrar devocional"}
        </SubmitButton>
        {today && (
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => {
              draft.discard();
              setEditing(false);
            }}
          >
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
