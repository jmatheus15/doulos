import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/organisms/password-reset-forms";

export const metadata: Metadata = { title: "Esqueci minha senha" };

export default function ForgotPasswordPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-semibold">Esqueci minha senha</h1>
        <p className="text-sm text-muted-foreground">Mandamos um link para o seu e-mail criar uma senha nova.</p>
      </div>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-muted-foreground">
        Lembrou?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
