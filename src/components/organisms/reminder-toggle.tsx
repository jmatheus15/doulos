"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api, ApiError } from "@/lib/api/client";
import { base64UrlToBytes, readReminderState, type ReminderState } from "@/lib/push-client";

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

const explain: Partial<Record<ReminderState, string>> = {
  "ios-install": "No iPhone, toque em Compartilhar → “Adicionar à Tela de Início” e abra o Doulos por lá para ativar as notificações.",
  unsupported: "Este navegador não recebe notificações. Tente o Chrome, o Edge ou o Firefox.",
  denied: "As notificações do Doulos estão bloqueadas neste navegador. Libere nas configurações do site e volte aqui.",
};

// O que cada perfil recebe com as notificações ligadas (ADR 0019 e 0027)
const what = {
  disciple: {
    off: "Receba o lembrete do devocional na hora que você escolher, nos dias em que ainda não fez o devocional, e avisos do grupo: resposta do líder, quem está orando por você e a véspera do encontro.",
    on: "Notificações ativas neste aparelho: lembrete do devocional e avisos do grupo.",
  },
  leader: {
    off: "Receba um aviso quando alguém do grupo fizer um pedido de oração e na véspera do encontro.",
    on: "Notificações ativas neste aparelho: pedidos novos e véspera do encontro.",
  },
};

/** Liga e desliga as notificações neste aparelho (ADR 0019 e 0027). */
export function ReminderToggle({ role = "disciple" }: { role?: keyof typeof what }) {
  const [state, setState] = useState<ReminderState>("loading");

  // Lê o estado do navegador (permissão e inscrição), não dados do servidor
  useEffect(() => {
    readReminderState().then(setState, () => setState("unsupported"));
  }, []);

  const enable = useApiMutation(
    async () => {
      if ((await Notification.requestPermission()) !== "granted") throw new ApiError(explain.denied!, 0, "permission_denied");
      let subscription: PushSubscription;
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
        await navigator.serviceWorker.ready;
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(VAPID_KEY!) });
      } catch {
        // O erro do navegador vem em inglês e técnico ("Registration failed…")
        throw new ApiError("Não foi possível ativar as notificações neste navegador. Tente de novo ou use o Chrome, o Edge ou o Firefox.", 0, "push_subscribe_failed");
      }
      await api("POST", "/api/push/subscriptions", subscription.toJSON());
    },
    { onSuccess: () => setState("on") },
  );

  const disable = useApiMutation(
    async () => {
      const subscription = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
      if (subscription) {
        await api("DELETE", "/api/push/subscriptions", { endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
    },
    { onSuccess: () => setState("off") },
  );

  if (!VAPID_KEY) return <p className="text-muted-foreground">As notificações ainda não estão disponíveis.</p>;
  if (state === "loading") return <p className="text-muted-foreground">Verificando este aparelho…</p>;
  if (explain[state]) return <p className="text-muted-foreground">{explain[state]}</p>;

  const on = state === "on";
  const mutation = on ? disable : enable;
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate();
      }}
    >
      <p>{on ? what[role].on : what[role].off}</p>
      <FormMessage error={mutation.error} />
      <SubmitButton variant={on ? "outline" : "default"} pending={mutation.isPending} className="justify-self-start">
        {on ? <BellOff aria-hidden /> : <Bell aria-hidden />}
        {on ? "Desativar notificações" : "Ativar notificações"}
      </SubmitButton>
    </form>
  );
}
