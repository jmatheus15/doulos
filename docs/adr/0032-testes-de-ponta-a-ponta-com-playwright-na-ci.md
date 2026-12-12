# 0032. Testes de ponta a ponta com Playwright na CI

- **Status:** Aceito
- **Data:** 2026-12-12

## Contexto

Os testes do Vitest cobrem regras, API e componentes isolados (ADR 0010), mas não uma tela quebrada: um botão que não hidrata, um seletor que mudou, um fluxo que depende de duas telas. Nas últimas versões, essas checagens eram feitas à mão, com roteiros de robô que ficavam fora do repositório.

## Decisão

- **Playwright** (`@playwright/test`), roteiros em `e2e/`, rodando no Chromium com a tela de um celular (Pixel 7), em pt-BR e no fuso de Brasília. O líder usa a tela de computador.
- **Roteiros** (um por fluxo que o grupo usa):
  - `discipulo`: registrar o devocional, a sequência subir e a reflexão aparecer no diário;
  - `oracao`: pedido para o grupo, outro discípulo orando, atualização da autora e o irmão vendo;
  - `trilha`: concluir a próxima lição e o líder ver a resposta;
  - `lider`: quem precisa de atenção (link do WhatsApp), encontro de hoje, presença e plano de leitura;
  - `cadastro`: cadastro com convite, boas-vindas uma vez só e baixar meus dados.
- **Dados:** o `globalSetup` sobe o MongoDB em memória na porta 27999 (ou usa o `npm run db:local` já ligado) e roda o seed. Os roteiros rodam um de cada vez (`workers: 1`), porque mudam o mesmo banco.
- **Servidor:** na CI, o build de produção (`npm run start`); localmente, `npm run dev`, reaproveitado se já estiver ligado.
- **CI:** um job próprio, `Testes de ponta a ponta`, ao lado do job de tipos, lint, testes e build. O `.env.local` da CI só tem valores de teste (banco local, segredo descartável). Se falhar, o relatório com o rastro de cada passo fica como artefato por 7 dias.
- O Vitest passa a olhar só `tests/`, para não rodar os `.spec.ts` do Playwright.

## Alternativas consideradas

- Cypress: mais pesado e com suporte pior a várias abas/contextos (dois usuários no mesmo teste). Rejeitado.
- Rodar os roteiros contra a produção: criaria dados falsos no banco do grupo. Rejeitado.

## Consequências

- O merge na `main` agora espera os dois jobs verdes (ADR 0017).
- `npm run e2e` recria os dados do banco local de demonstração.
- Notificações push não são testadas de ponta a ponta: o Chromium automatizado não se inscreve em serviços de push. Continuam cobertas pelos testes do Vitest (ADR 0027).
