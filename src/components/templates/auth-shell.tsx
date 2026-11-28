import { Logo } from "@/components/atoms/logo";

/** Esqueleto das telas de entrar e criar conta: logo e um cartão central. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-10">
      <Logo />
      <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">{children}</div>
    </main>
  );
}
