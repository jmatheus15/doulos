# 0003. Autenticação com NextAuth (Credentials + JWT) e "lembrar de mim"

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O PDF pede NextAuth com sessão em JWT. O grupo usa e-mail e senha. Parte dos acessos acontece em celulares emprestados, então a sessão não pode durar para sempre por padrão.

## Decisão

- Provider Credentials; `authorize` chama `verifyCredentials`, que bloqueia a conta por 15 min após 5 senhas erradas (contador no banco, funciona no serverless) e responde igual para e-mail inexistente e senha errada.
- Sessão JWT com `id` e `role` no token.
- "Lembrar de mim": `jwt.encode` define a validade do token (30 dias marcado, 12 h desmarcado) e `sessionCookieForBrowser` (`src/lib/remember.ts`) tira `Expires`/`Max-Age` do cookie quando a opção está desmarcada, virando cookie de navegador. O NextAuth v4 só aceita um `maxAge` global, por isso o ajuste no handler.

## Alternativas consideradas

- Sessão em banco (adapter): o PDF pede JWT. Rejeitado.
- Auth.js v5: ainda em beta. Rejeitado.

## Consequências

- Logout em todos os dispositivos não existe (JWT não é revogável); aceitável para o tamanho do grupo.
