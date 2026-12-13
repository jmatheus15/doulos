# 0047. Painel do líder dividido em Hoje e Grupo

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O painel do líder era uma página longa: números, lista, formulários do encontro e da leitura, e convite, tudo junto. O líder precisava rolar para descobrir o que fazer. Com a caixa "Para responder", os motivos de cuidado e os próximos passos (ADR 0041 a 0043), essa página ficaria ainda maior.

## Decisão

- **Duas abas**:
  - **Hoje** (`/lider`): só o que pede ação: quem precisa de você, a caixa "Para responder" (8 itens de cada vez), o encontro de hoje com presença e registro, o próximo encontro com o link para a pauta, os próximos passos e os aniversários.
  - **Grupo** (`/lider/grupo`): a lista do grupo, o resumo da semana, a tendência de 12 semanas, o encontro, a leitura e o convite.
- O Relatório saiu da barra de abas e virou um botão na aba Grupo. A barra continua com 5 abas: Hoje, Grupo, Oração, Trilha, Conta. `NavLink.also` mantém a aba Grupo marcada na ficha do discípulo e no relatório.
- **Cartão do discípulo**:
  - iniciais coloridas (átomo `Avatar`), com cores só dos tokens; a mesma pessoa tem sempre a mesma cor;
  - os 7 dias em bolinhas (`WeekDots`), com texto para leitor de tela;
  - o selo do motivo de cuidado principal.
- **Tendência de 12 semanas** (`GET /api/leader/trend`, `TrendChart`):
  - um eixo só, de 0 a 100%; a constância aparece em linha e a presença em pontos, porque encontros são eventos;
  - os textos ficam fora do SVG, para não encolher no celular;
  - passar o dedo mostra a semana, e uma tabela opcional traz os mesmos números para teclado e leitor de tela;
  - as cores `--chart-1` e `--chart-2` foram conferidas com o validador de daltonismo e contraste, no claro e no escuro.
- **No computador**, a ficha do discípulo tem a lista do grupo ao lado (`lider/discipulos/[id]/layout.tsx`), para trocar de pessoa sem voltar.

## Alternativas consideradas

- Manter uma página só, com abas internas: o link de cada parte não teria endereço próprio, e o "voltar" do celular se perderia.
- Seis abas na barra (com o Relatório): ficam pequenas demais num celular de 360 px.
- Biblioteca de gráficos (Recharts): uma dependência grande para um gráfico de duas séries.

## Consequências

- Os roteiros de ponta a ponta usam as abas novas. A revisão de acessibilidade (ADR 0040) inclui `/lider/grupo` e `/lider/encontro`.
