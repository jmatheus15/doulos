"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Input } from "@/components/atoms/ui/input";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { clearDrafts } from "@/hooks/use-draft";
import { api } from "@/lib/api/client";
import { dayKey } from "@/lib/dates";
import type { AccountDTO, Role } from "@/types";

/** Envia o formulário sem recarregar e sem o React limpar os campos (ADR 0006). */
const submit = (run: () => void) => (e: React.FormEvent) => {
  e.preventDefault();
  run();
};

/** Nome e, para o discípulo, a data de nascimento opcional (ADR 0043). */
export function ProfileForm({ name: initial, email, birthDate: initialBirth }: { name: string; email: string; birthDate?: string | null }) {
  const [name, setName] = useState(initial);
  const [birthDate, setBirthDate] = useState(initialBirth ?? "");
  const withBirth = initialBirth !== undefined;
  const save = useApiMutation(() => api<AccountDTO>("PATCH", "/api/me", withBirth ? { name, birthDate } : { name }));
  return (
    <form className="grid gap-4" onSubmit={submit(() => save.mutate())}>
      <Field id="name" label="Nome">
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={60} />
      </Field>
      <Field id="email" label="E-mail" hint="O e-mail é o seu login e não pode ser trocado por aqui.">
        <Input id="email" value={email} readOnly disabled />
      </Field>
      {withBirth && (
        <Field id="birth" label="Data de nascimento (opcional)" hint="Só o seu líder vê, para lembrar do seu aniversário.">
          <Input id="birth" type="date" min="1900-01-01" max={dayKey()} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-44" />
        </Field>
      )}
      <FormMessage error={save.error} success={save.isSuccess ? "Perfil atualizado" : null} />
      <SubmitButton pending={save.isPending} className="justify-self-start">
        Salvar perfil
      </SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  // A troca derruba todas as sessões, inclusive esta (ADR 0026): volta para o login com o aviso
  const change = useApiMutation(() => api("PUT", "/api/me/password", { currentPassword, newPassword }), {
    onSuccess: () => signOut({ callbackUrl: "/login?motivo=senha" }),
  });
  return (
    <form className="grid gap-4" onSubmit={submit(() => change.mutate())}>
      <Field id="current-password" label="Senha atual">
        <Input id="current-password" type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required />
      </Field>
      <Field id="new-password" label="Nova senha" hint="Mínimo de 8 caracteres, com letras e números. Depois de trocar, você entra de novo em todos os aparelhos.">
        <Input id="new-password" type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" required minLength={8} maxLength={72} />
      </Field>
      <FormMessage error={change.error} success={change.isSuccess ? "Senha alterada. Entre de novo com a nova senha…" : null} />
      <SubmitButton pending={change.isPending} className="justify-self-start">
        Trocar senha
      </SubmitButton>
    </form>
  );
}

export function JoinGroupForm({ leaderName }: { leaderName: string | null }) {
  const [inviteCode, setCode] = useState("");
  const join = useApiMutation(() => api<AccountDTO>("PUT", "/api/me/group", { inviteCode }), { onSuccess: () => setCode("") });
  return (
    <form className="grid gap-4" onSubmit={submit(() => join.mutate())}>
      <p>
        {leaderName ? (
          <>
            Você está no grupo de <strong>{leaderName}</strong>. Para trocar de grupo, use o código do novo líder.
          </>
        ) : (
          "Você ainda não está em um grupo. Peça o código de convite ao seu líder."
        )}
      </p>
      <Field id="invite" label="Código de convite">
        <Input id="invite" value={inviteCode} onChange={(e) => setCode(e.target.value)} required maxLength={12} className="uppercase" />
      </Field>
      <FormMessage error={join.error} success={join.data ? `Você entrou no grupo de ${join.data.leaderName}` : null} />
      <SubmitButton pending={join.isPending} className="justify-self-start">
        {leaderName ? "Trocar de grupo" : "Entrar no grupo"}
      </SubmitButton>
    </form>
  );
}

const consequence: Record<Role, string> = {
  disciple: "Seus devocionais, reflexões e pedidos de oração serão apagados para sempre.",
  leader: "Seus dados serão apagados para sempre. Seus discípulos ficam sem grupo, mas não perdem nada do que escreveram.",
};

export function DeleteAccountForm({ role }: { role: Role }) {
  const [password, setPassword] = useState("");
  const remove = useApiMutation(() => api("DELETE", "/api/me", { password }), {
    onSuccess: () => {
      clearDrafts();
      signOut({ callbackUrl: "/" });
    },
  });
  return (
    <form className="grid gap-4" onSubmit={submit(() => remove.mutate())}>
      <p>{consequence[role]}</p>
      <Field id="delete-password" label="Confirme com a sua senha">
        <Input id="delete-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </Field>
      <FormMessage error={remove.error} />
      <SubmitButton
        variant="destructive"
        pending={remove.isPending}
        pendingText="Apagando…"
        confirmText="Apagar sua conta e todos os seus dados? Não dá para desfazer."
        className="justify-self-start"
      >
        Apagar minha conta
      </SubmitButton>
    </form>
  );
}
