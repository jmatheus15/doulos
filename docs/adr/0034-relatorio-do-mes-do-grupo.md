# 0034. Relatório do mês do grupo

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O resumo da semana (ADR 0025) mostra o agora. Para a reunião de líderes e para enxergar a caminhada do grupo, o líder precisa de um balanço mensal que possa guardar e compartilhar.

## Decisão

- **`getMonthlyReport(leaderId, month)`** (`src/lib/services/report.ts`). Por discípulo, conta no mês:
  - dias com devocional;
  - presenças nos encontros com presença marcada;
  - pedidos feitos e pedidos respondidos (pelo `answeredAt`);
  - lições da trilha concluídas.

  Também calcula os totais do grupo, o número de encontros e os meses vizinhos para navegar: do mês em que o líder entrou até o atual.
- **Limites do mês:** no fuso de Brasília. Os devocionais e os encontros usam `YYYY-MM-DD`; as datas `Date` comparam com 00h de Brasília (03:00 UTC), como no resumo da semana. No mês atual, conta até hoje.
- **Quem entra:** só quem está no grupo hoje. Quem saiu não aparece.
- **`GET /api/leader/report?month=AAAA-MM`** devolve JSON (padrão: o mês atual). Mês inválido ou futuro é 422. Com `&format=csv`, baixa a planilha:
  - separador `;` e BOM UTF-8, para o Excel em português abrir com as colunas e os acentos certos;
  - célula que começa com `=`, `+`, `-` ou `@` ganha um `'` na frente, contra injeção de CSV (um nome de discípulo como `=HYPERLINK(...)`).
- **Página `/lider/relatorio?mes=AAAA-MM`**, com mês anterior e próximo, "Baixar planilha" e "Imprimir" (o navegador salva como PDF).

## Alternativas consideradas

- Gerar PDF no servidor: dependência pesada. A impressão do navegador já salva em PDF.
- Guardar relatórios prontos todo mês: os dados já estão no banco e a consulta é pequena (um grupo tem poucas pessoas).
- Incluir quem saiu do grupo: exigiria guardar o histórico de membros.

## Consequências

- Mudar uma presença antiga ou um devocional muda o relatório daquele mês. Ele é sempre recalculado.
