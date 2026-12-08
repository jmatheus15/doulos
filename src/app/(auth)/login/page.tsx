import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InstallApp } from "@/components/organisms/install-app";
import { LoginForm } from "@/components/organisms/login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-semibold">Entrar</h1>
        <p className="text-sm text-muted-foreground">Bem-vindo de volta.</p>
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
      <Link href="/esqueci-senha" className="-mt-2 justify-self-center text-sm font-medium text-primary underline-offset-4 hover:underline">
        Esqueci minha senha
      </Link>
      <p className="text-center text-sm text-muted-foreground">
        Não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-primary underline-offset-4 hover:underline">
          Cadastre-se
        </Link>
      </p>
      <div className="grid justify-items-center">
        <InstallApp onlyWhenAvailable />
      </div>
    </div>
  );
}
