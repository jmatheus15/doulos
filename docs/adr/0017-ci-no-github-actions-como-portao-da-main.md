# 0017. CI no GitHub Actions como portão da main

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto
Todo push na `main` publica em produção na Vercel. Até aqui, testes, lint e build só rodavam no computador de quem desenvolve: um esquecimento colocaria uma versão quebrada no ar para o grupo.

O ideal seria proteger a `main` no GitHub (só aceitar merge com o CI verde), mas o GitHub não oferece proteção de branch nem rulesets para repositório **privado** no plano gratuito (resposta da API: "Upgrade to GitHub Pro or make this repository public").

## Decisão
- `.github/workflows/ci.yml` roda em **todo push e todo PR**, em qualquer branch: `npm ci`, `next typegen` (tipos de rota que o `tsc` precisa), `tsc --noEmit`, `eslint`, `npm test` (MongoDB em memória, sem segredos) e `npm run build`.
- Fluxo (ADR 0011): o trabalho vai para `backend`/`frontend`, a branch é enviada ao GitHub, e o merge na `main` só acontece **depois do CI verde naquela branch**.
- Execuções repetidas da mesma branch se cancelam (`concurrency`), para economizar minutos.

## Alternativas consideradas
- Tornar o repositório público para ganhar proteção de branch: expõe o código de um app com dados pessoais de um grupo real. Rejeitado sem decisão explícita do dono.
- Pagar GitHub Pro: decisão de custo do dono; pode ser adotada depois sem mudar o workflow.
- Deixar a Vercel bloquear deploy com testes no build: o build da Vercel não deve depender de baixar MongoDB; e o erro só apareceria depois do merge. Rejeitado.

## Consequências
- O portão é de processo, não técnico: um push direto na `main` ainda passa. Se o repositório virar público ou Pro, basta ligar a regra "Require status checks: CI" na `main`.
- O job leva alguns minutos (download do MongoDB dos testes e build).
