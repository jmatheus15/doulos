# 0020. Sequência com folga semanal, marcos e calendário do ano

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

Na regra do ADR 0016, um único dia perdido zerava a sequência. Para quem vinha de 40 dias, perder um dia por doença ou viagem e ver o número voltar a zero desanima mais do que motiva. O grupo também pediu algo para celebrar a constância e uma visão do ano inteiro.

## Decisão

- **Folga semanal** (`computeStreak` em `src/lib/dates.ts`): um único dia perdido entre dois dias feitos não quebra a sequência se não houve outra folga nos 7 dias anteriores (`GRACE_EVERY = 7`). Dois dias seguidos perdidos zeram.
  - A folga **não conta** como dia feito: a sequência mostra só os dias em que a pessoa fez o devocional.
  - Se a pessoa perdeu ontem e ainda não fez hoje, ontem vira folga e a sequência continua viva até o fim de hoje.
  - A mesma regra vale para a maior sequência (`longest`), num passe único pelos dias em ordem.
  - `StreakInfo.graceDays` lista as folgas da sequência atual, para a interface marcar esses dias.
- **Marcos:** 7, 30, 100 e 365 dias (`MILESTONES`). São derivados da maior sequência, sem nada guardado no banco. `nextMilestone(n)` diz o próximo.
- **Calendário do ano:** `yearDays()` devolve 53 semanas de domingo a sábado terminando hoje. Vem em `DiscipleOverview.year` para o discípulo e para o líder. Na tela, as colunas rolam na horizontal e começam mostrando a semana atual (o grupo usa o celular).

## Alternativas consideradas

- Folga como item que se "compra" ou acumula (estilo Duolingo): exige estado no banco e explicação. Rejeitado (KISS).
- Contar a folga como dia feito: infla a sequência e esconde o dia perdido. Rejeitado.
- Guardar os marcos conquistados no banco: é cálculo puro sobre os devocionais. Rejeitado.

## Consequências

- O ADR 0016 continua valendo para o fuso e para "conta até ontem"; a regra de quebra passa a ser esta.
- A sequência do painel do líder usa a mesma função, então líder e discípulo veem o mesmo número.
- A visão geral fica um pouco maior (cerca de 370 dias); ainda é uma consulta só por discípulo.
