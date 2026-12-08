import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/organisms/password-reset-forms";

export const metadata: Metadata = { title: "Nova senha", referrer: "no-referrer" }; // o token na URL não vaza para outros sites

export default async function ResetPasswordPage({ searchParams }: PageProps<"/redefinir-senha">) {
  const { token } = await searchParams;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-semibold">Criar nova senha</h1>
        <p className="text-sm text-muted-foreground">Escolha a senha que vai usar daqui para frente.</p>
      </div>
      {typeof token === "string" && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>
          Este link está incompleto.{" "}
          <Link href="/esqueci-senha" className="font-medium text-primary underline-offset-4 hover:underline">
            Peça um link novo
          </Link>
          .
        </p>
      )}
    </div>
  );
}
