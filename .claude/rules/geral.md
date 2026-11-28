# Regras gerais

## Princípios
- **KISS:** a solução mais simples que resolve o problema inteiro. Nada de opção, camada ou abstração "para depois".
- **DRY:** uma regra de negócio mora em um lugar só (`src/lib/services`). Validação mora nos schemas Zod de `src/lib/validation.ts`. Se o mesmo trecho de JSX aparece 3 vezes, vira componente.
- **Herança** só para um "é um" verdadeiro (ex.: `NotFoundError` é um `AppError`). Em React, **composição** (props e children), nunca herança de componentes.
- **Atomic Design** no frontend (ver `frontend.md`).

## Segurança (nunca cortar)
- Toda entrada externa passa por Zod antes de tocar o banco; aceite só strings/números esperados (bloqueia injeção NoSQL).
- Toda consulta de recurso de usuário filtra pelo dono (`{ _id, user }` ou `{ _id, leader }`); o id do usuário vem da sessão, nunca do corpo da requisição.
- Proteção em camadas: `src/proxy.ts` nas páginas e verificação de sessão/papel em todo handler da API e Server Component.
- Conteúdo privado (reflexão "só para mim", pedido "só para o líder") é removido no servidor antes de sair.
- Nada de `dangerouslySetInnerHTML`. Segredos só em variáveis de ambiente.

## Testes
- Toda funcionalidade nova tem teste em `tests/`. Bug corrigido ganha teste que falhava antes.
- Testes de segurança para cada rota nova: 401, 403, 404 de outro dono, 422 de entrada inválida.
- Antes de qualquer merge: `npm test`, `npx tsc --noEmit`, `npx eslint` e `npm run build` passando.

## Documentação
- Toda decisão de arquitetura vira ADR em `docs/adr/` (modelo `0000-modelo.md`) e entra no índice.
- Mudou a API? Atualize a coleção em `docs/postman/` e o README.

## Git
- `main` estável (publica em produção). Backend na branch `backend`, frontend na branch `frontend`.
- Merge na `main` com `git merge --no-ff`. Push na `main` só quando o usuário pedir.
- Mensagens de commit em português, no formato `tipo: resumo` (feat, fix, refactor, docs, test, chore).
