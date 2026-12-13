# 0049. Encontros fixos da semana

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O grupo se reúne nos mesmos dias toda semana, mas o app só tinha um "próximo encontro" com data (ADR 0026). Depois de cada encontro, o líder precisava marcar o próximo de novo. Quando esquecia, o grupo ficava sem a data na tela de hoje e sem o aviso da véspera.

## Decisão

- **Encontro fixo** (`User.schedule`, só no líder): dia da semana (0 = domingo), horário, local e um nome opcional ("Célula", "Oração").
  - Até 7, **um por dia da semana**. A presença é guardada por data (ADR 0029), então dois encontros no mesmo dia dividiriam a mesma lista de presença. Dia repetido responde **409**.
  - Rotas: `GET/POST /api/leader/schedule` e `PUT/DELETE /api/leader/schedule/:id`.
- **"Não vai ter nesta semana"**: `PUT /api/leader/schedule/:id/skips { date, skipped }` guarda a data em `skipped` daquele encontro. Só aceita datas de hoje em diante e que caiam no dia da semana do encontro (senão **422**). As datas que já passaram são descartadas a cada gravação.
  - Mudar o dia da semana de um encontro apaga os cancelamentos dele: as datas antigas não caem mais no novo dia.
- O **encontro avulso** continua (ADR 0026), agora como "Encontro extra": um retiro, uma confraternização ou a troca de dia numa semana.
- **Uma regra só** (`meetingDays` em `src/lib/services/meeting.ts`) monta os dias de encontro de um período, com os fixos e o avulso. Todos os lugares que antes liam o avulso passaram a usá-la:
  - **próximo encontro** (`nextMeeting`): o primeiro dia não cancelado de hoje em diante, em até 8 semanas, ou o avulso marcado para mais longe. Aparece na tela de hoje do grupo com o nome, por exemplo "Próximo encontro: Célula";
  - **presença** (`lastMeeting`): o encontro mais recente que já chegou, nas últimas 2 semanas. Sem encontro fixo, o avulso antigo continua aparecendo até o líder marcar outro, como antes. No painel Hoje, a seção se chama "Encontro de hoje" ou "Último encontro";
  - **véspera**: o aviso sai para todos os encontros de amanhã, com o nome do encontro. Dia cancelado não avisa;
  - **pauta** e **resumo de domingo**.

## Alternativas consideradas

- Regra de repetição completa (a cada 15 dias, toda primeira sexta do mês): mais tela e mais casos para algo que o grupo ainda não pediu. Rejeitado (KISS). O encontro extra cobre a exceção.
- Gerar e gravar um encontro por semana: precisaria de uma tarefa agendada e de uma limpeza dos encontros gerados. Calcular as datas na hora é mais simples e não guarda nada a mais.
- Vários encontros no mesmo dia da semana: a lista de presença por data teria de ganhar um identificador do encontro. Rejeitado até alguém precisar.

## Consequências

- Os testes de interface e de ponta a ponta passam a contar com um encontro fixo no seed (a "Célula").
- Um avulso que cai no mesmo dia de um fixo divide com ele a lista de presença daquela data.
