import Link from "next/link";
import { buttonVariants } from "@/components/atoms/ui/button";

export default function NotFound() {
  return (
    <div className="grid justify-items-center gap-3 rounded-xl border bg-card p-8 text-center">
      <h2 className="font-semibold">Discípulo não encontrado</h2>
      <p className="text-sm text-muted-foreground">Ele não existe ou não faz parte do seu grupo.</p>
      <Link href="/lider" className={buttonVariants()}>
        Voltar ao grupo
      </Link>
    </div>
  );
}
