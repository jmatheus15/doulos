"use client";

import { useEffect, useState } from "react";
import { Bell, BookOpen, Flame, HandHeart, LayoutDashboard, Users, type LucideIcon } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";
import { InviteCode } from "@/components/molecules/invite-code";
import { InstallApp } from "@/components/organisms/install-app";
import { ReminderToggle } from "@/components/organisms/reminder-toggle";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

type Step = { Icon: LucideIcon; title: string; text: string; extra?: "invite" | "notify" };

const STEPS: Record<Role, Step[]> = {
  disciple: [
    { Icon: Flame, title: "Bem-vindo ao Doulos", text: "Todo dia, leia a Bíblia, marque que fez o devocional e conte o que Deus falou com você. Seu líder acompanha e pode responder." },
    { Icon: Flame, title: "Sua sequência", text: "Cada dia feito acende a chama. Perdeu um dia? Uma folga por semana não zera a sequência. Celebre os marcos de 7, 30 e 100 dias." },
    { Icon: HandHeart, title: "Oração e trilha", text: "Peça oração só para o líder ou para o grupo e toque em “Estou orando” nos pedidos dos irmãos. Na aba Trilha, um passo de cada vez no discipulado." },
    { Icon: Bell, title: "Fique por perto", text: "Ative as notificações para receber o lembrete do devocional e os avisos do grupo. Instale o app para abrir direto da tela inicial.", extra: "notify" },
  ],
  leader: [
    { Icon: Users, title: "Bem-vindo, líder", text: "Compartilhe o código de convite: quem se cadastrar com ele entra no seu grupo.", extra: "invite" },
    { Icon: LayoutDashboard, title: "Acompanhe o grupo", text: "No painel você vê quem já fez o devocional hoje, quem precisa de atenção (com mensagem pronta no WhatsApp) e o resumo da semana." },
    { Icon: BookOpen, title: "Leitura, encontro e trilha", text: "Defina a leitura do grupo, marque o próximo encontro e a presença, e acompanhe a trilha e as respostas de cada discípulo." },
    { Icon: Bell, title: "Fique por perto", text: "Ative as notificações para saber de pedidos de oração novos. Instale o app para abrir direto da tela inicial.", extra: "notify" },
  ],
};

/** Boas-vindas do primeiro acesso (ADR 0030). "Pular" ou "Começar" grava e as telas não voltam. */
export function Welcome({ role, inviteCode }: { role: Role; inviteCode?: string }) {
  const [open, setOpen] = useState(true);
  const [i, setI] = useState(0);
  const done = useApiMutation(() => api("PATCH", "/api/me", { onboarded: true }));
  const steps = STEPS[role];
  const step = steps[i];
  const last = i === steps.length - 1;
  const finish = () => {
    setOpen(false);
    done.mutate();
  };

  // Enquanto aberto: sem rolar a página por trás e Esc pula
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  });

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/40 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="boas-vindas"
        className="grid w-full max-w-md gap-5 rounded-t-3xl bg-background p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-xl sm:rounded-3xl sm:pb-6"
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-flame-soft text-flame">
          <step.Icon className="size-7" aria-hidden />
        </span>
        <div className="grid gap-2">
          <p className="text-sm text-muted-foreground">
            Passo {i + 1} de {steps.length}
          </p>
          <h2 id="boas-vindas" className="text-2xl font-bold tracking-tight">
            {step.title}
          </h2>
          <p className="leading-relaxed">{step.text}</p>
        </div>
        {step.extra === "invite" && inviteCode && <InviteCode code={inviteCode} />}
        {step.extra === "notify" && (
          <div className="grid gap-3 rounded-xl bg-secondary p-4">
            <ReminderToggle role={role} />
            <InstallApp />
          </div>
        )}
        <div className="flex items-center gap-2" aria-hidden>
          {steps.map((_, n) => (
            <span key={n} className={cn("h-1.5 flex-1 rounded-full", n <= i ? "bg-primary" : "bg-secondary")} />
          ))}
        </div>
        <div className="flex gap-2">
          {!last && (
            <Button type="button" variant="ghost" onClick={finish}>
              Pular
            </Button>
          )}
          <Button type="button" className="ml-auto" autoFocus onClick={() => (last ? finish() : setI(i + 1))}>
            {last ? "Começar" : "Próximo"}
          </Button>
        </div>
      </div>
    </div>
  );
}
