# 0005. API REST em Route Handlers do Next

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O usuário quer testar o backend pelo Postman. As escritas eram Server Actions, que não têm um contrato HTTP estável para chamar de fora.

## Decisão

API REST em `src/app/api/**/route.ts`, rotas em inglês e no plural:

| Método e rota | Quem | O que faz |
| --- | --- | --- |
| `POST /api/users` | público | Cadastro (líder ou discípulo com código de convite) |
| `GET /api/me` | logado | Usuário da sessão (detalhes e as rotas de conta e grupo no ADR 0018) |
| `GET /api/devotionals` | discípulo | Hoje, sequência, semana e diário |
| `PUT /api/devotionals/today` | discípulo | Cria ou atualiza o devocional de hoje |
| `PUT /api/devotionals/:id/reply` | líder | Responde uma reflexão |
| `PUT /api/devotionals/:id/amen` | líder | Define o amém (`{ "amen": true }`) |
| `GET /api/prayers` · `POST /api/prayers` | discípulo | Meus pedidos / novo pedido |
| `PATCH /api/prayers/:id` · `DELETE /api/prayers/:id` | discípulo dono | Marca respondido / apaga |
| `GET /api/prayers/group` | discípulo | Mural do grupo |
| `GET /api/leader/dashboard` | líder | Resumo do dia e código de convite |
| `GET /api/leader/disciples/:id` | líder | Detalhe de um discípulo do grupo |
| `GET /api/leader/prayers` | líder | Todos os pedidos do grupo |

Convenções: `handler()` (`src/lib/api/handler.ts`) autentica pela sessão do NextAuth (cookie), confere o papel, lê o JSON e converte erros. Sucesso devolve o recurso (`200`/`201`) ou `204`; erro devolve `{ "error": { "code", "message" } }`. Estados mudam com valor explícito (PATCH/PUT idempotentes), não com "toggle". Login e logout continuam nas rotas do NextAuth (`/api/auth/*`). Campos de estado são booleanos JSON de verdade (`done`, `private`, `amen`, `answered`), não o `"on"` de formulários HTML. Mensagens de validação em português: as dos campos são escritas à mão, e o resto usa a tradução `ptBR` do próprio Zod (`z.config` em `src/lib/validation.ts`).

## Alternativas consideradas

- GraphQL ou tRPC: sem cliente externo que precise disso e o Postman testa REST direto. Rejeitado.
- Manter Server Actions e expor API só para o Postman: dois pontos de entrada para cada ação. Rejeitado (DRY, ver ADR 0006).

## Consequências

- A API vira o único caminho de escrita, usado pelo front e pelo Postman.
- A proteção de rotas em camadas cobre `/api/**` pelo `handler()`.
