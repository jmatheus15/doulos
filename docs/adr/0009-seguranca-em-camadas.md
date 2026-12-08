# 0009. Segurança em camadas

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O app guarda reflexões espirituais e pedidos pessoais. Os ataques testados seguem o OWASP Top 10.

## Decisão

- Páginas: `src/proxy.ts` barra antes de renderizar; Server Components chamam `requireUser(role)`.
- API: `handler({ role })` responde 401/403 antes de chamar o service. O usuário da sessão é conferido no banco a cada requisição (ADR 0018): conta apagada não entra mais.
- Entrada validada com Zod (só tipos esperados, bloqueia `{ "$ne": null }`); ids validados com `isValidObjectId`.
- Consultas sempre filtradas pelo dono; recurso de outro usuário responde 404.
- Senhas com bcrypt (custo 12), bloqueio após 5 tentativas, mensagem igual para e-mail inexistente.
- Cabeçalhos: `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; `poweredByHeader: false`.
- CSRF: o NextAuth protege o login com token; a API aceita só JSON (`Content-Type: application/json`) e o cookie de sessão é `SameSite=Lax`, então um formulário de outro site não consegue enviar JSON com o cookie.

## Alternativas consideradas

- Rate limit por IP: precisa de armazenamento compartilhado (Redis) no serverless. Adiado; o bloqueio por conta cobre força bruta.

## Consequências

- Cada rota nova precisa dos testes 401/403/404/422 (`.claude/rules/geral.md`).
- O cadastro responde 409 para e-mail repetido, o que revela que o e-mail tem conta. Aceito: o cadastro precisa dizer por que falhou, e o login (onde a enumeração importa) continua com resposta única.
