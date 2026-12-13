import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { PrintButton } from "@/components/atoms/print-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { SectionHeader } from "@/components/molecules/section-header";
import { MonthReport } from "@/components/organisms/month-report";
import { ValidationError } from "@/lib/errors";
import { requireUser } from "@/lib/session";
import { getMonthlyReport, monthLabel } from "@/lib/services/report";

export const metadata: Metadata = { title: "Relatório do mês" };

const label = (m: string) => monthLabel(m).replace(/^./, (c) => c.toUpperCase());

/** Relatório do mês do grupo, com navegação entre meses, planilha e impressão (ADR 0034). */
export default async function ReportPage({ searchParams }: { searchParams: Promise<{ mes?: string | string[] }> }) {
  const user = await requireUser("leader");
  const { mes } = await searchParams;
  const report = await getMonthlyReport(user.id, typeof mes === "string" ? mes : undefined).catch((e) => {
    if (e instanceof ValidationError) redirect("/lider/relatorio"); // mês inválido ou futuro: o mês atual
    throw e;
  });
  const nav = buttonVariants({ variant: "ghost", size: "icon" });

  return (
    <>
      <section className="grid gap-4">
        <SectionHeader level={1} title="Relatório do mês" description="Como o grupo caminhou: devocionais, encontros, oração e trilha." />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {report.prev ? (
              <Link href={`/lider/relatorio?mes=${report.prev}`} className={nav} aria-label={`Mês anterior: ${monthLabel(report.prev)}`}>
                <ChevronLeft aria-hidden />
              </Link>
            ) : (
              <span className={`${nav} opacity-40`} aria-hidden>
                <ChevronLeft />
              </span>
            )}
            <h2 className="min-w-44 text-center text-lg font-semibold" aria-live="polite">
              {label(report.month)}
            </h2>
            {report.next ? (
              <Link href={`/lider/relatorio?mes=${report.next}`} className={nav} aria-label={`Próximo mês: ${monthLabel(report.next)}`}>
                <ChevronRight aria-hidden />
              </Link>
            ) : (
              <span className={`${nav} opacity-40`} aria-hidden>
                <ChevronRight />
              </span>
            )}
          </div>
          <div className="ml-auto flex gap-2 print:hidden">
            {/* Download direto da API, com o cookie da sessão */}
            <a href={`/api/leader/report?month=${report.month}&format=csv`} download className={buttonVariants({ variant: "outline" })}>
              <Download aria-hidden /> Baixar planilha
            </a>
            <PrintButton />
          </div>
        </div>
      </section>
      <MonthReport report={report} />
    </>
  );
}
