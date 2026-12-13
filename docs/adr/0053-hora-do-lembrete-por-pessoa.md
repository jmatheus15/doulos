# 0053. Hora do lembrete escolhida por cada pessoa

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O lembrete do devocional chegava às 20h para todos (ADR 0019), porque o plano gratuito da Vercel só rodava cron uma vez por dia. Para quem faz o devocional de manhã, às 20h já é tarde.

A documentação atual da Vercel (julho de 2026) permite até **100 crons por projeto** no plano gratuito. Cada um roda **uma vez por dia**, em algum momento dentro da hora marcada ("±59 min"), e a entrega é "best effort", sem nova tentativa.

## Decisão

- **Um cron diário por hora**, das 6h às 22h de Brasília (17 entradas em `vercel.json`, todas para `/api/cron/reminders`). A lista de horas fica em `src/lib/reminder-hours.ts`, e um teste confere que ela bate com o `vercel.json`.
- **Hora por pessoa**: `PATCH /api/me { reminderHour }`, de 6 a 22. Sem valor, continua às 20h. Vale para a notificação e para o e-mail.
- **A cada disparo**, recebe o lembrete quem:
  - é discípulo, ainda não fez o devocional hoje e ainda não foi lembrado hoje (`remindedOn`);
  - tem a hora escolhida **igual ou anterior** à hora atual.

  Se o cron de uma hora atrasar ou falhar, a pessoa é lembrada no disparo seguinte. A marcação é feita pessoa a pessoa, antes do envio, para que dois disparos simultâneos não lembrem a mesma pessoa duas vezes.
- **Uma vez por dia, a partir das 20h**: a véspera do encontro e o resumo do líder rodam no primeiro disparo depois das 20h. A trava (`CronLock`, `_id` = "evening:AAAA-MM-DD", chave única) impede que rodem de novo.

## Alternativas consideradas

- Cron de hora em hora pelo GitHub Actions: exigiria copiar o `CRON_SECRET` para o GitHub e gastaria minutos do repositório privado. Desnecessário com os crons diários da Vercel.
- Plano pago da Vercel: custo para um grupo pequeno. Rejeitado.
- Qualquer minuto: a Vercel gratuita só garante a hora. Por isso o app oferece só horas cheias e diz "perto dessa hora".

## Consequências

- Substitui o horário fixo do ADR 0019.
- O lembrete chega em algum momento da hora escolhida, não no minuto exato.
