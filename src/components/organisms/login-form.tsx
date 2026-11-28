"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Input } from "@/components/atoms/ui/input";
import { Label } from "@/components/atoms/ui/label";
import { safeCallback } from "@/lib/safe-redirect";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const target = safeCallback(params.get("callbackUrl"));

  function onSubmit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const res = await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        remember: String(formData.get("remember") === "on"),
        redirect: false,
      });
      if (res?.ok) {
        router.replace(target);
        router.refresh();
      } else {
        setError("E-mail ou senha incorretos. Após 5 tentativas a conta fica bloqueada por 15 minutos.");
      }
    });
  }

  return (
    // onSubmit em vez de action: o React 19 limpa formulários com action, e o e-mail sumia após uma senha errada
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(new FormData(e.currentTarget));
      }}
      className="grid gap-4"
    >
      {params.get("cadastro") === "ok" && (
        <p role="status" className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
          Conta criada! Entre com seu e-mail e senha.
        </p>
      )}
      <div className="grid gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Senha</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Label className="w-fit cursor-pointer gap-2 font-normal">
        <Checkbox name="remember" />
        Lembrar de mim por 30 dias
      </Label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden />}
        Entrar
      </Button>
    </form>
  );
}
