"use client";

import { useRouter } from "next/navigation";
import { RefreshCw, UserMinus } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { InviteCode } from "@/components/molecules/invite-code";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";

/** Código de convite com a opção de gerar um novo (quando o atual vazou). Usado no painel e na conta. */
export function InviteCodeManager({ code }: { code: string }) {
  const regen = useApiMutation(() => api<{ inviteCode: string }>("POST", "/api/leader/invite-code"));
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        regen.mutate();
      }}
    >
      <InviteCode code={regen.data?.inviteCode ?? code} />
      <FormMessage error={regen.error} success={regen.isSuccess ? "Código novo gerado. O anterior não funciona mais." : null} />
      <SubmitButton
        variant="ghost"
        size="sm"
        pending={regen.isPending}
        confirmText="Gerar um código novo? O código atual deixará de funcionar para novos cadastros."
        className="justify-self-start"
      >
        <RefreshCw aria-hidden /> Gerar novo código
      </SubmitButton>
    </form>
  );
}

/** Tira o discípulo do grupo e volta para o painel. */
export function RemoveDiscipleButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const remove = useApiMutation(() => api("DELETE", `/api/leader/disciples/${id}`), { onSuccess: () => router.push("/lider") });
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        remove.mutate();
      }}
    >
      <SubmitButton
        variant="outline"
        size="sm"
        pending={remove.isPending}
        confirmText={`Tirar ${name} do grupo? Os devocionais e pedidos continuam com ${name}, mas você deixa de vê-los.`}
        className="justify-self-start text-destructive"
      >
        <UserMinus aria-hidden /> Tirar do grupo
      </SubmitButton>
      <FormMessage error={remove.error} />
    </form>
  );
}
