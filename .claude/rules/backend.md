---
paths:
  - "src/app/api/**"
  - "src/lib/**"
  - "src/models/**"
  - "src/proxy.ts"
---

# Regras do backend

## Camadas
1. **Service** (`src/lib/services`): regra de negócio. Recebe o id do usuário autenticado e a entrada crua (`unknown`), valida com Zod, fala com o Mongoose e devolve DTOs (`src/types`). Não conhece HTTP.
2. **Handler** (`src/app/api/**/route.ts`): adaptador fino. Usa `handler()` de `src/lib/api/handler.ts`, que autentica, confere o papel, lê o JSON, chama o service e converte erros em resposta. Nada de regra de negócio no handler.
3. **Model** (`src/models`): schema Mongoose com `models.X ?? model(...)` (sobrevive ao hot reload).

## Convenções
- Comandos (criar, alterar, apagar) **lançam** um `AppError` (`src/lib/errors.ts`) quando falham; consultas devolvem `null` quando não acham.
- Erros: `ValidationError` 422, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409. Recurso de outro usuário responde **404** (não revela que existe).
- Respostas JSON: sucesso devolve o recurso direto (`200`, `201` na criação, `204` sem corpo); erro devolve `{ "error": { "code", "message" } }`.
- Rotas da API em inglês, no plural (`/api/prayers/:id`). Alterar estado com o valor explícito (`PATCH { "answered": true }`), não com "toggle".
- Datas do devocional são `YYYY-MM-DD` no fuso `America/Sao_Paulo` (`src/lib/dates.ts`).
- Conexão sempre por `connectDB()` (Singleton). Nunca crie outra conexão.
- Senhas: bcrypt custo 12; o campo `password` tem `select: false`.
