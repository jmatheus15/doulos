# Doulos — instruções para o Claude

App de acompanhamento de discipulado cristão usado por um grupo real. O discípulo registra o devocional diário (com a reflexão "o que Deus falou"), mantém uma sequência de dias e faz pedidos de oração; o líder acompanha o grupo, responde reflexões e ora pelos pedidos.

Leia também `AGENTS.md`: o Next.js 16 mudou APIs; consulte `node_modules/next/dist/docs/` antes de usar algo do Next.

## Stack

Next.js 16 (App Router, `src/`) · TypeScript · MongoDB Atlas + Mongoose · NextAuth v4 (Credentials, JWT) · bcrypt · Zod · TanStack Query · Zustand · Tailwind CSS 4 + shadcn/ui · Vitest + mongodb-memory-server. Deploy na Vercel (`main` publica em produção).

## Comandos

| Comando | Para quê |
| --- | --- |
| `npm run db:local` | Sobe um MongoDB em memória na porta 27999 (o `.env.local` aponta para ele) |
| `npm run seed` | Recria os dados de demonstração no banco local (recusa qualquer banco que não seja local) |
| `npm run dev` | App em http://localhost:3000 |
| `npm test` | Todos os testes (sobem o próprio MongoDB em memória) |
| `npx tsc --noEmit` · `npx eslint` · `npm run build` | Tipos, lint e build de produção |
| `npm run api:test` | Roda a coleção do Postman (Newman) contra o app local |
| `npm run e2e` | Testes de ponta a ponta (Playwright): sobem o banco em memória, recriam o seed e usam o app num Chromium de celular |
| `npm run ux:audit` | Teste de UX e UI: capturas e medidas de todas as telas em `ux-report/` (ADR 0048) |

Atenção: não rode `npm run build` nem `npx next typegen` com o `npm run dev` ligado. Eles escrevem em `.next` e o servidor de desenvolvimento passa a responder 404 nas rotas novas ou a recarregar a página sem parar. Se acontecer, pare o dev, apague `.next` e suba de novo.

## Arquitetura (resumo; detalhes em `docs/adr/`)

```
src/
  app/            rotas (Atomic Design: "pages"); app/api/** = API REST
  components/
    atoms/        peças indivisíveis; atoms/ui = primitivos do shadcn
    molecules/    combinações pequenas (item de oração, link de navegação…)
    organisms/    blocos com comportamento (formulários, listas, cabeçalho…)
    templates/    esqueletos de página (casca do app, casca de autenticação)
  hooks/          useApiMutation (escritas pela API)
  lib/
    services/     regras de negócio (única fonte de verdade)
    api/          adaptadores HTTP: handler, erros → resposta, cliente do front
    errors.ts     hierarquia de erros (AppError e filhos)
  models/         schemas Mongoose
  store/          Zustand (só estado de interface)
  types/          tipos compartilhados
docs/adr/         decisões de arquitetura
docs/postman/     coleção e ambientes do Postman
```

Fluxo: **leitura** = Server Component → service. **Escrita** = componente cliente → `useMutation` → `/api/...` → service → `router.refresh()`.

## Regras de trabalho

- As regras detalhadas estão em `.claude/rules/` (gerais, backend e frontend). Siga-as.
- Princípios: **Atomic Design**, **DRY**, **KISS**; herança só onde ela modela um "é um" real (ver ADR 0008).
- Toda funcionalidade nova ganha teste. Toda rota nova ganha teste de segurança (sem login → 401, papel errado → 403, recurso de outro usuário → 404) e uma requisição na coleção do Postman.
- Toda decisão de arquitetura vira um ADR em `docs/adr/` (copie `0000-modelo.md`, próximo número livre) e entra no índice `docs/adr/README.md`.
- Git: `main` é estável e publica em produção. Trabalho de backend na branch `backend`, de frontend na branch `frontend`; entram na `main` com `git merge --no-ff` só com testes, lint e build passando. Nunca faça push na `main` sem o usuário pedir.
- Textos da interface e da documentação em português do Brasil; código (nomes, tipos, rotas da API) em inglês.
- Não mexa na pasta `video/` (fora do escopo do app).
