# 0027. Avisos de cuidado por notificação

- **Status:** Aceito
- **Data:** 2026-12-09

## Contexto

O app já mandava o lembrete das 20h (ADR 0019), mas o resto do cuidado ficava invisível até a pessoa abrir o app. O discípulo não sabia que o líder respondeu, nem que alguém estava orando por ele. O líder não sabia de pedidos novos.

## Decisão

- **`notify(userIds, { title, body, url })`** em `src/lib/services/notify.ts`: manda para todos os aparelhos inscritos dessas pessoas, reaproveitando o envio do lembrete diário (`sendPush`, que também apaga inscrições vencidas).
  - Nunca derruba a ação que o disparou: sem chaves de push, ou com o serviço fora do ar, só registra o erro e segue.
  - É chamado logo depois da ação, dentro da mesma requisição (no serverless, uma promessa solta pode ser cortada).
- **Quando avisa:**
  - Líder respondeu a reflexão ou disse amém → o discípulo ("Pr. Marcos respondeu sua reflexão"). Retirar o amém não avisa.
  - Alguém começou a orar por um pedido → o autor ("Bruno Lima está orando pelo seu pedido"). Tocar de novo, parar de orar ou orar pelo próprio pedido não avisam.
  - Pedido de oração novo → o líder do grupo ("Ana Clara fez um pedido de oração").
  - Véspera do encontro (ADR 0026) → o grupo inteiro, líder incluído, no mesmo cron das 20h.
- **Sem conteúdo privado na notificação:** ela aparece na tela de bloqueio. O texto da resposta e o texto do pedido (que pode ser "só para o líder") não vão; só quem fez e o que fez, com "Toque para ver".
- **O líder também ativa notificações:** `POST/DELETE /api/push/subscriptions` deixam de ser só do discípulo. O lembrete de devocional continua indo só para discípulos.
- Uma chave só, "notificações neste aparelho", para lembrete e avisos de cuidado.

## Alternativas consideradas

- Preferências por tipo de aviso: ninguém pediu e são poucos avisos por semana. Rejeitado por ora (KISS).
- Central de notificações dentro do app (sino com lista): mais tela e mais coleção; o celular já guarda as notificações. Rejeitado por ora.
- Enviar depois da resposta (`after()`): não roda nos testes fora de requisição e o ganho é de poucos milissegundos. Rejeitado.

## Consequências

- Responder, dizer amém, orar e criar pedido ficam um pouco mais lentos quando a pessoa avisada tem aparelhos inscritos (uma chamada ao serviço de push).
- Quem desliga as notificações no aparelho para de receber tudo, lembrete e cuidado.
