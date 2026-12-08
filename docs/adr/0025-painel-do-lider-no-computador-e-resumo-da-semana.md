# 0025. Painel do líder no computador e resumo da semana

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

O líder acompanha o grupo pelo celular no dia a dia, mas usa o computador para olhar a semana com calma. O painel era uma coluna estreita pensada para o celular, só com o dia de hoje, e o líder precisava abrir cada discípulo para perceber quem estava sumindo.

## Decisão

- **Resumo da semana** (`src/lib/services/summary.ts`, `GET /api/leader/summary`, só líder). "Semana" são os últimos 7 dias terminando hoje (não a semana do calendário), para o domingo não começar zerado.
  - Devocionais por dia, total da semana e da semana anterior.
  - Dias feitos por discípulo nesta semana e na anterior (de 0 a 7).
  - **Precisam de atenção:** quem está há 3 dias ou mais sem devocional (`MISSING_AFTER_DAYS`) e quem nunca fez, primeiro os mais sumidos.
  - Pedidos de oração abertos e respondidos na semana. Para isso o pedido ganha `answeredAt`, gravado ao marcar "Deus respondeu" e apagado ao desmarcar.
  - Só entram discípulos do próprio líder.
- **Contato pelo WhatsApp sem guardar telefone:** o botão abre `https://wa.me/?text=…` com uma mensagem pronta, e o líder escolhe o contato no próprio WhatsApp. O app não pede nem guarda o número de ninguém.
- **Tela larga no computador:** para o líder, a área logada vai até 72 rem a partir de `lg` (1024 px). O painel vira duas colunas (atenção e lista à esquerda; resumo, leitura e convite à direita) e a página do discípulo também (constância, ano e anotações de um lado; pedidos e diário do outro). No celular, tudo continua em uma coluna.
- **Gráficos sem biblioteca:** barras em HTML/CSS com uma cor só (`flame`, a cor da constância), valores em texto, `title` em cada barra e uma tabela para leitor de tela.

## Alternativas consideradas

- Biblioteca de gráficos (Recharts, Chart.js): dezenas de KB para um gráfico de 7 barras. Rejeitado (KISS).
- Guardar o telefone do discípulo para abrir a conversa direto: dado pessoal a mais para proteger. Rejeitado; o link sem número resolve.
- Semana de domingo a sábado: no domingo de manhã o resumo estaria vazio. Rejeitado.

## Consequências

- Pedidos respondidos antes desta versão não têm `answeredAt` e não entram na conta da semana.
- Com o Gmail configurado (ADR 0022), o mesmo resumo pode ir por e-mail ao líder no domingo, reaproveitando `getWeeklySummary`.
