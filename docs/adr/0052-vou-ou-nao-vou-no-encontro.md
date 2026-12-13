# 0052. "Vou" ou "Não vou" no encontro

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O líder só sabia quem iria ao encontro perguntando a cada um no WhatsApp. Saber antes ajuda a preparar o lanche, o lugar e a procurar quem não vai.

## Decisão

- **Resposta** (`Rsvp`): líder, discípulo, data do encontro e `going`. Uma por discípulo e data; responder de novo troca a resposta.
- `PUT /api/meeting/rsvp { date, going }`, só para o discípulo. Aceita apenas datas de hoje em diante em que há encontro do grupo dele, fixo ou avulso, e não cancelado (`meetingDays`, ADR 0049). Outras datas recebem **422**. Quem está sem grupo recebe **404**.
- **Discípulo**: os botões "Vou" e "Não vou" ficam no cartão do próximo encontro, na tela de hoje. O botão escolhido fica preenchido e tem `aria-pressed`.
- **Líder**: o resumo ("2 vão, 1 não vai, 3 sem resposta") aparece no cartão do próximo encontro em Hoje e na pauta (`MeetingAgenda.rsvp`). Os nomes aparecem ao abrir o resumo.
- Só contam os discípulos que estão no grupo hoje. Sair do grupo, trocar de grupo ou apagar a conta apaga as respostas.

## Alternativas consideradas

- Guardar a resposta na presença (`Attendance`): o documento passaria a existir antes do encontro e seria contado como encontro realizado no relatório, na tendência e no motivo "faltou aos encontros". Rejeitado.
- Avisar o líder a cada resposta: notificação demais. O resumo de Hoje basta.

## Consequências

- A resposta é um aviso, não a presença: quem disse "Vou" e faltou continua marcado como ausente.
