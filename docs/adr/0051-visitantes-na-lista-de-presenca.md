# 0051. Visitantes na lista de presença

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O líder marcava a presença do grupo no painel Hoje, mas para registrar quem visitou o encontro precisava abrir outra página (ADR 0050). É no fim do encontro, com a lista na mão, que ele lembra de quem veio.

## Decisão

- A presença do encontro (`getAttendanceMeeting`) traz `visitors`: os visitantes acompanhados e quem veio naquele dia, com `present`.
- `PUT /api/leader/attendance` aceita `visitors` (ids). Marca a visita de quem está na lista e desmarca quem tinha vindo naquele dia e saiu da lista.
  - A regra de visita é a mesma da página Visitas (`applyVisit`): quando o visitante volta, o lembrete de "Já falei" aparece de novo, e um arquivado volta a ser acompanhado.
  - Sem o campo, a presença não mexe nos visitantes (clientes antigos continuam funcionando).
  - Visitante de outro líder: **422**, como acontece com os discípulos na presença. A lista é conferida antes de gravar qualquer coisa.
- **Visitante novo** direto na presença: o campo usa `POST /api/leader/visitors` com a data do encontro, e o visitante já entra marcado. Enter nesse campo adiciona o visitante, não salva o encontro.

## Alternativas consideradas

- Visitantes como presença anônima ("vieram 3 visitantes"): sem o nome, não dá para procurar a pessoa depois. Rejeitado.
- Uma rota só para marcar visitantes no encontro: mais um envio para o mesmo botão "Salvar encontro". Rejeitado (KISS).

## Consequências

- O atalho "Teve visitante?" (ADR 0050) saiu da presença: agora o visitante é marcado ali mesmo.
