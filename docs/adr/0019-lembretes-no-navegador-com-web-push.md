# 0019. Lembretes no navegador com Web Push

- **Status:** Aceito (o horário fixo das 20h foi substituído pelo ADR 0053)
- **Data:** 2026-12-08

## Contexto
O grupo pediu lembretes no navegador e por e-mail. O e-mail depende de um domínio próprio (os serviços de envio não aceitam remetente em `vercel.app`), que o grupo ainda não tem; o lembrete no navegador não depende de conta externa nenhuma.

## Decisão
- **Web Push com VAPID** (biblioteca `web-push`): as chaves são geradas por nós (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` = URL do site, sem expor e-mail). Nada de Firebase nem serviço pago.
- **Um lembrete por dia às 20h de Brasília**, só para **discípulos que ainda não fizeram o devocional** e ativaram o lembrete. Cron da Vercel (`vercel.json`, `0 23 * * *` UTC; o Brasil não tem horário de verão). Horário fixo: o plano gratuito da Vercel só roda cron uma vez por dia.
- **Rotas:** `POST /api/push/subscriptions` (ativa neste aparelho; corpo = a `PushSubscription` do navegador) e `DELETE /api/push/subscriptions` (`{ endpoint }`), só discípulo. `GET /api/cron/reminders` só aceita `Authorization: Bearer <CRON_SECRET>` (comparação em tempo constante; sem segredo configurado, recusa tudo).
- **Segurança (SSRF):** o servidor faz POST no endpoint da inscrição, então só aceitamos `https` dos serviços de push conhecidos (FCM/Chrome, Mozilla, Apple, `*.notify.windows.com`/Edge). Um endpoint apontando para `169.254.169.254` ou `localhost` é recusado com 422.
- **Manutenção:** inscrição que o serviço de push responde 404/410 (aparelho desinstalou, permissão revogada) é apagada no próprio envio. Apagar a conta apaga as inscrições.
- **Um aparelho, um dono:** se outra pessoa ativar o lembrete no mesmo navegador, a inscrição passa a ser dela.
- **Frontend:** o app vira PWA instalável (`app/manifest.ts`, ícones, `public/sw.js` que mostra a notificação e abre a tela "Hoje" no clique). O botão de ativar fica em "Minha conta". No iPhone, o Safari só entrega push com o app adicionado à tela de início (iOS 16.4+); a tela explica isso.

## Alternativas consideradas
- Firebase Cloud Messaging direto: conta e SDK a mais para o mesmo resultado. Rejeitado (KISS).
- Horário escolhido por cada pessoa: exigiria cron a cada hora (plano pago da Vercel). Adiado.
- WhatsApp: custo e aprovação de templates pela Meta. Adiado.
- E-mail agora: depende de domínio próprio. Fica para quando o grupo tiver um domínio.

## Consequências
- Variáveis novas na Vercel: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (vai para o navegador; precisa existir no build), `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.
- O cron é testado com o segredo nos testes automáticos; o envio real só acontece em produção.
