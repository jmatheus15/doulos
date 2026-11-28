# 0011. Fluxo de git: main, backend e frontend

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O usuário pediu "main / ramo backend / ramo frontend". A `main` publica em produção na Vercel a cada push.

## Decisão

- `main`: estável. Só recebe merge com testes, lint e build passando. Documentação pode ir direto nela.
- `backend`: API, services, erros, Postman.
- `frontend`: Atomic Design, TanStack Query, telas. Criada a partir da `main` depois do merge do backend, porque consome a API.
- Merge com `git merge --no-ff` (o histórico mostra o que veio de cada ramo). Push na `main` só quando o usuário pede.

## Alternativas consideradas

- Git flow completo (develop, release, hotfix): cerimônia demais para um projeto de uma pessoa. Rejeitado (KISS).

## Consequências

- Cada ramo deixa a `main` funcionando sozinha: o ramo backend mantém as telas funcionando até o ramo frontend trocar as Server Actions pela API. Para isso, `src/actions/result.ts` converte os erros dos services em `{ ok, message }` (ponte marcada com `shortcut:` e removida no ramo frontend).
