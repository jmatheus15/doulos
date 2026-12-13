# 0035. Monitoramento de erros com aviso por e-mail

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Um erro em produção só era descoberto quando alguém do grupo reclamava ou quando alguém abria os logs da Vercel. O app já envia e-mail pelo Gmail (ADR 0022).

## Decisão

- **`reportError(error, { source, where })`** (`src/lib/services/monitoring.ts`) registra o erro em `ErrorLog`, agrupado por uma impressão digital (hash de origem + rota + mensagem), com contagem, primeira e última vez.
  - Guarda só a mensagem e a rota **sem a query**: o link de nova senha leva o token. Nada de corpo, cabeçalhos ou cookies.
  - O registro some 30 dias depois da última ocorrência (índice TTL).
  - Nunca lança e espera no máximo 5 s, para não segurar a resposta quando o banco está fora do ar.
- **De onde vêm os erros:**
  - Do servidor: `onRequestError` em `src/instrumentation.ts` (páginas e rotas do Next) e `errorResponse` (500 inesperado da API).
  - Do navegador: a tela "Algo deu errado" faz `POST /api/errors { message, path, digest? }`, só com login. Com `digest`, o erro nasceu no servidor e já foi registrado, então não duplica.
- **Aviso por e-mail** para `ALERT_EMAIL` ou, se vazio, para a própria conta `GMAIL_USER`:
  - no máximo um e-mail por erro a cada 24 h;
  - no máximo 10 e-mails de erro por dia no total;
  - no máximo 200 erros novos guardados por dia, contra enxurrada.

  Sem o Gmail configurado, só registra.

## Alternativas consideradas

- Sentry: é o padrão do mercado, mas exige outra conta, outro painel, mudanças no build e envio de dados para fora. Pode substituir este registro no futuro sem mexer nos chamadores: basta trocar o `reportError`.
- Só os logs da Vercel: ninguém é avisado.

## Consequências

- Erros esperados (4xx, `AppError`) não entram: são respostas normais.
- O e-mail traz a mensagem e a rota; o detalhe completo (stack) continua nos logs da Vercel.
