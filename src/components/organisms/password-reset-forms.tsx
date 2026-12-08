"use client";

import Link from "next/link";
import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Input } from "@/components/atoms/ui/input";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";

const linkClass = "font-medium text-primary underline-offset-4 hover:underline";

/** Pede o link de nova senha. A resposta é a mesma exista ou não a conta (ADR 0022). */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const send = useApiMutation(() => api("POST", "/api/password-resets", { email }));

  if (send.isSuccess) {
    return (
      <div className="grid gap-3" role="status">
        <p>
          Se houver uma conta com <strong className="font-semibold">{email}</strong>, enviamos um link para criar uma nova senha. Ele vale por 1 hora.
        </p>
        <p className="text-sm text-muted-foreground">Não chegou? Confira a caixa de spam ou peça de novo daqui a 2 minutos.</p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        send.mutate();
      }}
    >
      <Field id="email" label="E-mail da sua conta">
        <Input id="email" type="email" autoComplete="email" required maxLength={120} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <FormMessage error={send.error} />
      <SubmitButton pending={send.isPending} pendingText="Enviando…">
        Enviar link
      </SubmitButton>
    </form>
  );
}

/** Cria a nova senha com o token que veio no link do e-mail. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const reset = useApiMutation(() => api("POST", "/api/password-resets/confirm", { token, password }));

  if (reset.isSuccess) {
    return (
      <div className="grid gap-3" role="status">
        <p>Senha nova criada. Já pode entrar com ela.</p>
        <Link href="/login" className={linkClass}>
          Ir para o login
        </Link>
      </div>
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        reset.mutate();
      }}
    >
      <Field id="password" label="Nova senha" hint="Mínimo de 8 caracteres, com letras e números.">
        <Input id="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <FormMessage error={reset.error} />
      {reset.error && (
        <Link href="/esqueci-senha" className={`text-sm ${linkClass}`}>
          Pedir um link novo
        </Link>
      )}
      <SubmitButton pending={reset.isPending} pendingText="Salvando…">
        Salvar nova senha
      </SubmitButton>
    </form>
  );
}
