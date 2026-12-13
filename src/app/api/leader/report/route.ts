import { route } from "@/lib/api/handler";
import { getMonthlyReport, reportCsv } from "@/lib/services/report";

/** Relatório do mês: ?month=AAAA-MM (padrão: o atual). Com &format=csv, baixa a planilha. */
export const GET = route(
  async ({ user, req }) => {
    const query = new URL(req.url).searchParams;
    const report = await getMonthlyReport(user.id, query.get("month") ?? undefined);
    if (query.get("format") !== "csv") return report;
    return new Response(reportCsv(report), {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="doulos-relatorio-${report.month}.csv"` },
    });
  },
  { role: "leader" },
);
