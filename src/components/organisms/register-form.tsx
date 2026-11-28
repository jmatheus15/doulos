"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Input } from "@/components/atoms/ui/input";
import { Label } from "@/components/atoms/ui/label";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

const roles: { value: Role; title: string; desc: string }[] = [
  { value: "disciple", title: "Sou discípulo", desc: "Entro no grupo com o código do meu líder" },
  { value: "leader", title: "Sou líder", desc: "Crio um grupo e acompanho meus discípulos" },
];

export function RegisterForm() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("disciple");
  const register = useApiMutation((body: Record<string, FormDataEntryValue>) => api("POST", "/api/users", body), {
    onSuccess: () => router.push("/login?cadastro=ok"),
  });

  return (
    // onSubmit (não action): o React 19 limparia os campos e um erro obrigaria a digitar tudo de novo
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        register.mutate(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      <fieldset className="grid gap-2 sm:grid-cols-2">
        <legend className="sr-only">Perfil</legend>
        {roles.map((r) => (
          <label
            key={r.value}
            className={cn(
              "cursor-pointer rounded-lg border p-3 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              role === r.value ? "border-primary bg-primary/5" : "hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name="role"
              value={r.value}
              checked={role === r.value}
              onChange={() => setRole(r.value)}
              className="sr-only"
            />
            <span className="block font-medium">{r.title}</span>
            <span className="text-muted-foreground">{r.desc}</span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" autoComplete="name" required minLength={2} maxLength={60} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required maxLength={120} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Senha</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
        <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres, com letras e números.</p>
      </div>
      {role === "disciple" && (
        <div className="grid gap-2">
          <Label htmlFor="inviteCode">Código de convite do líder</Label>
          <Input id="inviteCode" name="inviteCode" required maxLength={12} className="uppercase" />
        </div>
      )}
      <FormMessage error={register.error} />
      <SubmitButton size="lg" pending={register.isPending} pendingText="Criando conta…">
        Criar conta
      </SubmitButton>
    </form>
  );
}
