# 0042. Motivos de cuidado e "Quero conversar"

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O painel só avisava "3 dias ou mais sem devocional". Outros sinais de que alguém precisa de cuidado passavam despercebidos. E o discípulo não tinha um jeito simples de dizer "preciso de você" sem expor o motivo.

## Decisão

- `getCareAlerts` devolve, por discípulo, os motivos **com o porquê**, nesta ordem de prioridade:
  1. **talk**: pediu para conversar, com o recado opcional;
  2. **missing**: 3 dias ou mais sem devocional, com a sequência que tinha antes de parar;
  3. **new**: entrou há 3 dias ou mais e ainda não fez nenhum devocional;
  4. **absent**: faltou aos 2 últimos encontros com presença marcada. Só contam encontros depois de ele entrar;
  5. **prayer**: tem um pedido aberto sem notícia há 30 dias ou mais.
- Quem pediu conversa vem primeiro; depois, quem tem mais motivos e mais dias sem devocional.
- **"Quero conversar"**: o campo `talkRequest` (`{ at, note }`) fica no usuário.
  - `PUT /api/me/talk-request` cria o pedido; pedir de novo só troca o recado. `DELETE` desiste.
  - O líder resolve com `DELETE /api/leader/disciples/:id/talk-request`.
  - O líder recebe **um** aviso, sem o recado: a notificação aparece na tela de bloqueio.
  - O pedido some quando o discípulo troca de grupo ou é tirado do grupo.
- Cada motivo vira uma mensagem pronta diferente no WhatsApp, montada no frontend.

## Alternativas consideradas

- Detectar crise pelo texto das reflexões: invasivo, sujeito a erro e fora do que um app de grupo deve fazer.
- Um campo de mensagem livre para o líder: o app não quer virar um chat. A conversa acontece pessoalmente ou no WhatsApp.

## Consequências

- Os limites (3 dias, 2 encontros, 30 dias) são constantes em `leader-today.ts` e `summary.ts`.
- O recado do "Quero conversar" só aparece no painel do líder.
