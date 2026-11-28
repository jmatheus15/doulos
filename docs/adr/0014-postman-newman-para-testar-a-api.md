# 0014. Postman + Newman para testar a API

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O usuário quer testar as chamadas da API pelo Postman.

## Decisão

- Coleção `docs/postman/Doulos.postman_collection.json` com pastas por recurso, testes (`pm.test`) em cada requisição e variáveis encadeadas (ids salvos de uma chamada para a próxima).
- Login pelo fluxo do próprio NextAuth: `GET /api/auth/csrf` → `POST /api/auth/callback/credentials` (formulário com `csrfToken`, `email`, `password`); o Postman guarda o cookie de sessão sozinho.
- Ambientes `local` (contas de demonstração do seed) e `producao` (e-mail e senha em branco, preenchidos por quem testa).
- `npm run api:test` roda a coleção com o Newman contra o app local.

## Alternativas consideradas

- Token Bearer só para a API: exigiria um segundo mecanismo de autenticação. Rejeitado (KISS).

## Consequências

- A coleção é também documentação viva da API.
