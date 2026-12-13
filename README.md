# Doulos — acompanhamento de discipulado

**Online:** https://doulos-sigma.vercel.app

Aplicação web para grupos de discipulado cristão. O **discípulo** marca o devocional do dia, escreve o que Deus falou com ele e acompanha a sua sequência (streak). O **líder** vê quem já fez o devocional hoje, lê as reflexões e acompanha os pedidos de oração do grupo.

## Funcionalidades

| Perfil | O que faz |
| --- | --- |
| Discípulo | Marca "Fiz meu devocional hoje" (a chama acende) + "O que Deus falou com você?" (obrigatório) + passagem lida |
| Discípulo | Reflexão privada: "Guardar só para mim" — o líder vê que o dia foi feito, mas não o texto |
| Discípulo | Streak atual, maior sequência, total de devocionais e os últimos 7 dias |
| Discípulo | Folga semanal: um dia perdido por semana não zera a sequência (ADR 0020) |
| Discípulo | Marcos de 7, 30, 100 e 365 dias e calendário do ano com os dias feitos |
| Discípulo | Leitura do grupo: a passagem que o líder definiu aparece na tela de hoje |
| Discípulo | Versículo do dia e aba Diário com as reflexões anteriores e o calendário do ano |
| Todos | No celular, navegação por abas no rodapé; no computador, no cabeçalho (ADR 0024) |
| Discípulo | Trilha de discipulado: 4 etapas e 12 lições com passagem, texto e pergunta (ADR 0028) |
| Discípulo | Pedidos de oração para **só o líder** ou **todo o grupo**: criar, marcar "Deus respondeu", reabrir, apagar (com confirmação) |
| Discípulo | Mural do grupo com os pedidos que os irmãos compartilharam e o botão "Estou orando" (o autor vê quem está orando) |
| Discípulo | Atualizações no próprio pedido ("minha avó saiu da UTI"); quem está orando recebe aviso, também quando Deus responde (ADR 0031) |
| Discípulo | Próximo encontro do grupo (data, hora e local) na tela de hoje |
| Discípulo | Vê a resposta e o "Amém" do líder em cada reflexão |
| Todos | "Esqueci minha senha": link por e-mail, válido por 1 hora e uma vez só (ADR 0022) |
| Todos | Boas-vindas no primeiro acesso e "Baixar meus dados" (diário, pedidos e trilha em texto ou JSON), ADR 0030 |
| Todos | Instalar o Doulos como aplicativo no celular ou no computador (PWA) |
| Discípulo | Lembrete diário por notificação e, se quiser, por e-mail, na hora que escolher entre 6h e 22h (ADR 0053) |
| Discípulo | "Vou" ou "Não vou" no próximo encontro; o líder vê quem vai em Hoje e na pauta (ADR 0052) |
| Discípulo | "Sua jornada" na Trilha: as etapas que o líder marcou, com aviso a cada etapa nova (ADR 0054) |
| Todos | Avisos no celular: resposta e amém do líder, alguém orando pelo seu pedido, pedido novo (para o líder) e véspera do encontro (ADR 0027) |
| Líder | Código de convite do grupo (o discípulo usa no cadastro) |
| Líder | Painel de hoje: "3 de 6 já fizeram", pendentes primeiro com "último devocional há N dias", streak, filtro e busca |
| Líder | Resumo da semana: devocionais por dia, comparação com a semana anterior, dias feitos por discípulo e pedidos (ADR 0025) |
| Líder | "Precisam de atenção": quem está há 3 dias ou mais sem devocional, com mensagem pronta no WhatsApp |
| Líder | No computador, painel em duas colunas |
| Líder | Acompanha a trilha de cada discípulo: etapa, lições concluídas e respostas |
| Líder | Marca o próximo encontro do grupo e também pode orar pelos pedidos |
| Líder | Marca a presença no encontro e vê o histórico de cada discípulo (ADR 0029) |
| Líder | Plano de leitura: escolhe um livro e o grupo lê um capítulo por dia |
| Líder | Responde reflexões e diz "Amém" |
| Líder | Todos os pedidos de oração do grupo (`/lider/oracao`), inclusive os "só para você" |
| Líder | Página de cada discípulo (`/lider/discipulos/[id]`): streak, calendário do ano, reflexões e pedidos de oração |
| Líder | Define a leitura do grupo (passagem e recado) para todos lerem a mesma |
| Líder | Anotações privadas sobre cada discípulo (encontros, motivos de oração); o discípulo nunca vê |
| Líder | Relatório do mês: devocionais, presença, pedidos e lições por discípulo, com planilha e impressão (ADR 0034) |
| Líder | Editor da trilha: adapta o texto e a pergunta das lições e cria lições novas só para o grupo (ADR 0033) |
| Líder | Painel Hoje: caixa "Para responder" com reflexões, pedidos e lições novas, respondendo ali mesmo (ADR 0041) |
| Líder | Motivos de cuidado com o porquê (sumiu, faltou aos encontros, não começou, pedido sem notícia) e mensagem de WhatsApp para cada um (ADR 0042) |
| Discípulo | "Quero conversar": avisa o líder com um toque, com recado opcional (ADR 0042) |
| Líder | Próximo passo com data nas anotações e aniversários do grupo (ADR 0043) |
| Líder | Jornada do discípulo (etapas com data) e linha do tempo da caminhada (ADR 0044) |
| Líder | Pauta do encontro gerada, registro do que foi estudado e reflexões destacadas (ADR 0045) |
| Líder | Resumo de domingo por notificação e e-mail (ADR 0046) |
| Líder | Encontros fixos da semana: cadastra uma vez, o grupo vê sempre o próximo, e dá para avisar que numa semana não vai ter (ADR 0049) |
| Líder | Visitantes marcados na mesma lista de presença, com "Visitante novo" ali mesmo (ADR 0051) |
| Líder | Visitantes do encontro (quem convidou, quantas vezes veio, "Já falei", convite para o app) e visitas às casas com agenda e "há mais tempo sem visita" (ADR 0050) |
| Todos | Modo escuro: segue o tema do celular ou fica fixo em claro/escuro (ADR 0036) |
| Todos | Letra grande em Minha conta → Aparência, por aparelho (ADR 0039) |
| Todos | Rascunho automático: a reflexão e a resposta da lição voltam se a internet cair ou o app fechar (ADR 0037) |
| Todos | Apagar pedido ou anotação com "Desfazer" no lugar da janela de confirmação (ADR 0038) |
| Sistema | Erros inesperados registrados e avisados por e-mail, no máximo um por dia por erro (ADR 0035) |

## Tecnologias

- **Next.js 16** (App Router, Server Components, Server Actions, `proxy.ts`) + **TypeScript**
- **MongoDB Atlas** + **Mongoose** com conexão Singleton (`src/lib/db.ts`)
- **NextAuth.js** (Credentials, sessão JWT) + **bcrypt** (custo 12)
- **Tailwind CSS 4** + **shadcn/ui**, ícones **lucide**
- **Zustand** para o filtro do painel do líder (estado só de UI)
- **next/image** (imagem da página inicial com srcset, WebP/AVIF e blur) e **next/link** com prefetch
- **Zod** para validação de entrada
- **Vitest** + **mongodb-memory-server** para testes

## Como rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha NEXTAUTH_SECRET; MONGODB_URI pode apontar para o banco local abaixo
npm run db:local             # terminal 1: MongoDB em memória (mongodb://127.0.0.1:27999/doulos)
npm run seed                 # dados de demonstração (só funciona em banco local)
npm run dev                  # terminal 2: http://localhost:3000
```

Gere o `NEXTAUTH_SECRET` com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Primeiro uso:** cadastre-se como **líder**, copie o código de convite do painel e cadastre um **discípulo** com esse código.

## API REST

O backend é uma API REST no próprio Next (`src/app/api`), usada pelo frontend e testável pelo Postman. Rotas, papéis e convenções estão no [ADR 0005](docs/adr/0005-api-rest-em-route-handlers-do-next.md).

- Autenticação pelo cookie de sessão do NextAuth: `GET /api/auth/csrf` e depois `POST /api/auth/callback/credentials` (formulário com `csrfToken`, `email`, `password`).
- Corpo sempre em JSON (`Content-Type: application/json`; outro tipo responde 415).
- Erros: `{ "error": { "code": "validation_error", "message": "…" } }` com 401, 403, 404, 409, 415 ou 422.
- Conta e grupo (ADR 0018): `GET/PATCH/DELETE /api/me`, `PUT /api/me/password`, `PUT /api/me/group`, `POST /api/leader/invite-code`, `DELETE /api/leader/disciples/:id`.
- Lembretes (ADR 0019 e 0027): `POST/DELETE /api/push/subscriptions` (discípulo e líder) e `GET /api/cron/reminders` (só o agendador da Vercel, com `CRON_SECRET`), de hora em hora das 6h às 22h, com um cron diário por hora (ADR 0053).
- Senha e e-mail (ADR 0022): `POST /api/password-resets` (público, sempre 204), `POST /api/password-resets/confirm` e `PATCH /api/me { "emailReminders": true }`.
- Atualizações no pedido (ADR 0031): `POST /api/prayers/:id/updates` (autor).
- Relatório do mês (ADR 0034): `GET /api/leader/report?month=AAAA-MM`, ou `&format=csv` para a planilha.
- Editor da trilha (ADR 0033): `GET /api/leader/trail`, `POST /api/leader/trail/lessons`, `PUT/DELETE /api/leader/trail/lessons/:slug`.
- Erros (ADR 0035): `POST /api/errors` (a tela de erro do navegador, com login).
- Painel Hoje (ADR 0041 a 0043): `GET /api/leader/today`; `PUT /api/leader/inbox/seen { kind, id }` ou `{ "all": true }`.
- Quero conversar (ADR 0042): `PUT/DELETE /api/me/talk-request { note }` (discípulo); `DELETE /api/leader/disciples/:id/talk-request` (líder).
- Próximo passo (ADR 0043): `POST /api/leader/disciples/:id/notes { text, followUpOn }`; `PATCH .../notes/:noteId { done }`. Aniversário: `PATCH /api/me { birthDate }`.
- Jornada (ADR 0044): `PUT /api/leader/disciples/:id/journey { step, date }`.
- Encontro (ADR 0045): `GET /api/leader/agenda`; `PUT /api/devotionals/:id/highlight { highlight }`; `PUT /api/leader/attendance { date, present, summary }`.
- Tendência do grupo (ADR 0047): `GET /api/leader/trend`.
- Encontros fixos (ADR 0049): `GET/POST /api/leader/schedule`, `PUT/DELETE /api/leader/schedule/:id`, `PUT /api/leader/schedule/:id/skips { date, skipped }`.
- Presença com visitantes (ADR 0051): `PUT /api/leader/attendance { date, present, summary, visitors }`.
- Vou no encontro (ADR 0052): `PUT /api/meeting/rsvp { date, going }` (discípulo); o resumo vem em `GET /api/leader/agenda`.
- Hora do lembrete (ADR 0053): `PATCH /api/me { reminderHour }` (6 a 22). A jornada do discípulo (ADR 0054) vem em `GET /api/me`.
- Visitantes e visitas (ADR 0050): `GET/POST /api/leader/visitors`, `PATCH/DELETE /api/leader/visitors/:id`, `PUT /api/leader/visitors/:id/visits { date, came }`; `GET/POST /api/leader/visits`, `PATCH/DELETE /api/leader/visits/:id`.
- Meus dados (ADR 0030): `GET /api/me/export` (texto) ou `?format=json`; `PATCH /api/me { "onboarded": true }`.
- Presença e plano (ADR 0029): `GET/PUT /api/leader/attendance`; `PUT /api/leader/reading` aceita `{ "book": "João" }`.
- Trilha (ADR 0028): `GET /api/trail`, `GET/PUT /api/trail/lessons/:slug` (discípulo); o progresso vem em `GET /api/leader/disciples/:id`.
- Cuidado (ADR 0026): `PUT /api/prayers/:id/praying`, `GET /api/meeting`, `PUT/DELETE /api/leader/meeting`.
- Resumo da semana (ADR 0025): `GET /api/leader/summary` (líder).
- Engajamento (ADR 0021): `GET /api/reading` (leitura do grupo), `PUT/DELETE /api/leader/reading`, `POST /api/leader/disciples/:id/notes` e `DELETE /api/leader/disciples/:id/notes/:noteId` (as anotações vêm em `GET /api/leader/disciples/:id`).
- CI (ADR 0017): toda branch roda tipos, lint, testes e build no GitHub Actions; merge na `main` só com o CI verde.

### Postman

Importe `docs/postman/Doulos.postman_collection.json` e um dos ambientes (`local` ou `producao`) da mesma pasta. Rode as pastas na ordem: o login guarda o cookie e os ids passam de uma chamada para a próxima. Pela linha de comando, com o app local rodando e o seed aplicado:

```bash
npm run api:test
```

## Testes

```bash
npm test
```

Os testes sobem um MongoDB em memória (não precisam de Atlas). Toda funcionalidade nova ganha um teste para evitar regressão.

Testes de ponta a ponta (ADR 0032): um Chromium de verdade, com a tela de um celular, percorre os fluxos do grupo (devocional, oração, trilha, painel do líder, cadastro, o líder no celular: relatório, trilha do grupo e modo escuro, e rascunho, Desfazer e letra grande, o acompanhamento do líder: conversa, caixa Para responder, jornada, próximo passo e pauta, os encontros fixos e as visitas, e o Vou, o visitante na presença, a jornada e a hora do lembrete). O roteiro `e2e/acessibilidade.spec.ts` passa o axe (WCAG 2.2 A e AA) em todas as telas, no tema claro e no escuro (ADR 0040). Eles sobem o próprio banco em memória e recriam os dados de demonstração:

```bash
npx playwright install chromium   # só na primeira vez
npm run e2e
```

Teste de UX e UI do site inteiro (ADR 0048): todas as telas no celular claro, escuro, com letra grande e no computador, mais um grupo de 30 pessoas e um grupo vazio. As capturas e as medidas vão para `ux-report/`. O relatório está em [docs/ux/teste-ux-ui-2026-12.md](docs/ux/teste-ux-ui-2026-12.md), e o roteiro para testar com pessoas do grupo em [docs/ux/roteiro-teste-com-pessoas.md](docs/ux/roteiro-teste-com-pessoas.md):

```bash
npm run ux:audit
```

| Arquivo | Cobre |
| --- | --- |
| `tests/dates.test.ts` | Cálculo da streak com folga semanal, marcos, calendário do ano, fuso de Brasília, versículo do dia |
| `tests/password-reset.test.ts` | Esqueci a senha: link, uso único, validade, limite de pedidos, falha do Gmail, envenenamento do Host, NoSQL |
| `tests/care-ui.test.tsx` | Quem está orando (nomes para o autor, número para os outros) e o cartão do encontro |
| `tests/prayer-updates.test.ts` | Atualizações no pedido: avisos a quem ora, resposta sem repetir, IDOR, limite de 20, exportação |
| `tests/export.test.ts` | Exportar meus dados: texto e JSON, só os dados de quem pede, sem cache, anotações do líder |
| `tests/onboarding.test.ts` | Boas-vindas: conta nova vê uma vez, só aceita true |
| `tests/group-tools-ui.test.tsx` | Histórico de presença e "dia X de Y" no cartão da leitura |
| `tests/group-tools.test.ts` | Presença (IDOR, datas, limpeza) e plano de leitura (capítulo do dia, fim do plano, livros) |
| `tests/trail-ui.test.tsx` | Progresso da trilha na tela do líder (etapa, barra, resposta como texto) |
| `tests/trail-editor.test.ts` | Editor da trilha: adaptar e voltar ao original, lição nova, limite, IDOR entre líderes, 401/403/404/422 |
| `tests/leader-care.test.ts` | Caixa Para responder (entra, sai, volta, 14 dias, privado nunca), motivos de cuidado, Quero conversar sem recado na notificação, aniversários (29/02), próximos passos, jornada, pauta, tendência, resumo de domingo e pedido antigo sem listas |
| `tests/leader-care-ui.test.tsx` | Motivos com o porquê, mensagem de WhatsApp por motivo, caixa (Visto, tudo visto), cartão com iniciais e 7 dias, tendência com tabela, linha do tempo, "Quero conversar" e abas Hoje/Grupo |
| `tests/leader-care-security.test.ts` | 401, 403, 404 de outro grupo e 422 (NoSQL) nas 9 rotas novas do acompanhamento |
| `tests/meetings-visits.test.ts` | Encontros fixos (próximo, cancelado, presença, véspera, um por dia), visitantes ("Já falei" que volta, arquivado que volta) e visitas às casas (ordem, linha do tempo, limpeza ao sair do grupo e ao apagar a conta, exportação) |
| `tests/meetings-visits-ui.test.tsx` | Editor dos encontros fixos, cartão do visitante (completo e no Hoje, XSS), lista de 8 por vez, convite pelo WhatsApp e planejador de visitas |
| `tests/presence-rsvp-reminders.test.ts` | Visitantes na presença (marca, desmarca, outro líder), Vou no encontro (dia sem encontro, cancelado, sem grupo, 401/403/422, limpeza), hora do lembrete (uma vez por dia, atraso do cron, véspera uma vez só, crons do vercel.json) e aviso de etapa nova |
| `tests/presence-rsvp-ui.test.tsx` | Presença com visitantes (XSS, contagem), botões Vou/Não vou, resumo de quem vai, hora do lembrete e jornada na Trilha |
| `tests/meetings-visits-security.test.ts` | 401, 403, 404 de outro líder e 422 (NoSQL) nas 14 rotas de encontros fixos, visitantes e visitas |
| `tests/report.test.ts` | Relatório do mês: contagens no fuso de Brasília, limites do mês, planilha com injeção de CSV, 401/403/422 |
| `tests/usability-ui.test.tsx` | Desfazer (cancela o DELETE, confirma uma vez só, keepalive), rascunhos apagados ao sair, letra grande (cookie, classe, rem) e grupo de rádio do tema |
| `tests/report-theme-ui.test.tsx` | Relatório na tela (XSS, porcentagens), modo escuro (cookie, classe, CSS), parágrafos da lição e largura da página no celular |
| `tests/monitoring.test.ts` | Erros: agrupamento, um e-mail por dia, limite diário, sem token na rota, rota do navegador |
| `tests/trail.test.ts` | Trilha: conteúdo, progresso, edição, visão e aviso do líder, slugs maliciosos, 401/403/404/422 |
| `tests/notifications.test.ts` | Avisos de cuidado: quem recebe, quando não repete, sem texto privado e sem quebrar a ação |
| `tests/care.test.ts` | "Estou orando" (quem pode, IDOR, 422) e próximo encontro (datas, outro grupo, 403) |
| `tests/session-version.test.ts` | Trocar ou redefinir a senha derruba as sessões abertas |
| `tests/summary.test.ts` | Resumo da semana: contas por dia, comparação, quem sumiu, pedidos e só o próprio grupo |
| `tests/engagement.test.ts` | Leitura do grupo e anotações do líder, com 401/403/404 (IDOR)/422 e limpeza ao sair do grupo |
| `tests/engagement-ui.test.tsx` | Folga e marcos no cartão de constância, calendário do ano e leitura do grupo escapando XSS |
| `tests/users.test.ts` | Cadastro de líder/discípulo, código de convite, login |
| `tests/account.test.ts` | Minha conta (nome, senha, excluir) e gestão do grupo, com IDOR, mass assignment e NoSQL |
| `tests/reminders.test.ts` | Lembretes: inscrições, quem recebe, inscrições vencidas, SSRF e o segredo do cron |
| `tests/api.test.ts` | Rotas da API: status, formato de erro, 401/403/404/409/415/422, IDOR e mass assignment |
| `tests/devotionals.test.ts` | Registrar/editar devocional, campos obrigatórios |
| `tests/prayers.test.ts` | CRUD de pedidos de oração |
| `tests/group.test.ts` | Painel do líder e página do discípulo |
| `tests/remember-me.test.ts` | "Lembrar de mim": token de 30 dias × 12 h e cookie de navegador |
| `tests/reply-privacy.test.ts` | Reflexão privada e resposta/amém do líder |
| `tests/prayer-visibility.test.ts` | Pedido só para o líder × grupo e mural |
| `tests/navigation.test.tsx` | Abas do celular: a aba certa marcada em cada rota |
| `tests/push-client.test.ts` | Chave VAPID no navegador e qual opção de instalar o app mostrar em cada aparelho |
| `tests/leader-filter.test.ts` | Store Zustand do filtro |
| `tests/security*.test.ts` | Ataques (tabela abaixo) |

### Ataques testados

| Ataque (OWASP) | Defesa | Teste |
| --- | --- | --- |
| Injeção NoSQL (`{"$ne": null}` no login, convite e ids) | Zod aceita só strings; ids validados com `isValidObjectId` | `security.test.ts` |
| IDOR: alterar/apagar pedido de outro, ver discípulo de outro grupo | Toda consulta filtra por `{ _id, user }` / `{ _id, leader }`; id vem da sessão, nunca do formulário | `security.test.ts`, `security-access.test.ts` |
| Escalada de privilégio / mass assignment (`role: "admin"`, campos extras) | Enum de papéis; documento montado campo a campo | `security.test.ts` |
| Acesso sem login / com papel errado | `proxy.ts` + `requireUser()` em cada page e action | `security-access.test.ts` |
| JWT forjado ou adulterado | Assinatura verificada com `NEXTAUTH_SECRET` | `security-access.test.ts` |
| Envenenamento do link de senha (Host falso) / roubo do token no banco | Link montado com `NEXTAUTH_URL`; banco guarda só o SHA-256 do token, válido 1 h e uma vez | `password-reset.test.ts` |
| Força bruta no login | Bloqueio de 15 min após 5 erros (guardado no banco, funciona no serverless) | `security.test.ts` |
| Enumeração de usuários | Mesma resposta e bcrypt "falso" quando o e-mail não existe | `security.test.ts` |
| Senha em texto puro / vazamento do hash | bcrypt; campo `password` com `select: false` | `security.test.ts` |
| XSS armazenado (`<script>`, `onerror`, `onload`) | React escapa; nada de `dangerouslySetInnerHTML` | `security-xss.test.tsx` |
| Open redirect (`?callbackUrl=//evil.com`) | `safeCallback` aceita só caminhos internos | `security-xss.test.tsx` |
| Exportação levando dados de outra pessoa ou ficando em cache | Consulta só pelo id da sessão; senha e tokens fora; `Cache-Control: no-store` | `export.test.ts` |
| Vazamento de reflexão privada / pedido "só para o líder" | Conteúdo removido no servidor antes de chegar ao líder; mural filtra por `visibility: "group"` e pelo grupo | `reply-privacy.test.ts`, `prayer-visibility.test.ts` |
| Anotações do líder lidas por outro líder ou pelo discípulo | Filtro por `{ leader, disciple }`, discípulo conferido no grupo; anotações apagadas quando a relação acaba | `engagement.test.ts` |
| Líder respondendo discípulo de outro grupo (IDOR) | Resposta só se o devocional for de um discípulo do líder e não for privado | `reply-privacy.test.ts` |
| Senha roubada com sessão já aberta | Trocar ou redefinir a senha sobe `sessionVersion` e todo JWT antigo deixa de valer | `session-version.test.ts` |
| Sessão esquecida em computador compartilhado | Sem "lembrar de mim", o cookie some ao fechar o navegador e o token expira em 12 h | `remember-me.test.ts` |
| Payload gigante (DoS) | Limites de tamanho no Zod | `security.test.ts` |
| Clickjacking / MIME sniffing | `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` | `security.test.ts` |

CSRF: o NextAuth usa token CSRF no login e as Server Actions do Next checam a origem da requisição.

## Estrutura

```
src/
  app/            rotas (App Router)
    (auth)/       login e cadastro (layout centralizado)
    (app)/        área logada: layout com menu, loading.tsx e error.tsx
      discipulo/  devocional e oracao/
      lider/      painel e discipulos/[id]/
    api/          API REST (ADR 0005); api/auth/ é o NextAuth
  components/     Atomic Design: atoms (+ ui do shadcn), molecules, organisms, templates
  hooks/          useApiMutation (escritas pela API com TanStack Query)
  lib/            db (Singleton), auth, sessão, validação, datas, errors (hierarquia de erros)
    services/     regras de negócio (única fonte de verdade)
    api/          handler da API (auth, JSON, erros → resposta) e cliente do frontend
  models/         schemas Mongoose
  store/          Zustand
  types/          tipos TypeScript
  proxy.ts        proteção de rotas antes da renderização
tests/            testes Vitest
docs/adr/         decisões de arquitetura (ADRs)
docs/postman/     coleção e ambientes do Postman
scripts/          banco local e seed
```

## Deploy na Vercel

1. Suba o projeto para o GitHub e importe na Vercel.
2. Em **Settings → Environment Variables** cadastre `MONGODB_URI` e `NEXTAUTH_SECRET` (`NEXTAUTH_URL` = URL do deploy).
3. No MongoDB Atlas, em **Network Access**, libere o acesso (`0.0.0.0/0`, já que a Vercel não tem IP fixo).
4. Lembretes por notificação (ADR 0019): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` e `CRON_SECRET`.
5. E-mail (ADR 0022): siga o passo a passo em [docs/email.md](docs/email.md). Resumo: conta Gmail do grupo com verificação em duas etapas, senha de app, `GMAIL_USER` e `GMAIL_APP_PASSWORD` na Vercel (opcional: `ALERT_EMAIL` para os avisos de erro) e um novo deploy. Para testar no computador: `npm run mail:test -- seu-email@exemplo.com`.
