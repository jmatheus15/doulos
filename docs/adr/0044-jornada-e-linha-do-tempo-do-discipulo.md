# 0044. Jornada e linha do tempo do discípulo

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O app mostrava a constância (sequência e calendário), mas não o crescimento: quando a pessoa começou a caminhar com Jesus, quando se batizou, quando passou a servir.

## Decisão

- **Etapas fixas** em `src/lib/journey.ts`: começou a caminhar com Jesus, batismo, começou a servir e começou a discipular alguém. O líder marca cada uma com a data (`PUT /api/leader/disciples/:id/journey`, `{ step, date }`; `date: ""` tira).
- O campo `journey` do usuário guarda as etapas na ordem da caminhada. Etapa inventada ou data futura dão **422**; discípulo de outro grupo dá **404**.
- **Linha do tempo** (`getTimeline`): junta a entrada no app, o primeiro devocional, as etapas, as lições concluídas e os pedidos respondidos, do mais recente para o mais antigo (até 60 itens). As anotações do líder ficam de fora, porque a linha do tempo é sobre a caminhada do discípulo.
- As etapas são fatos sobre a pessoa: continuam se ela trocar de grupo e saem no "Baixar meus dados".

## Alternativas consideradas

- Etapas livres escritas pelo líder: cada grupo escreveria de um jeito, e a linha do tempo perderia o sentido.
- Mostrar a jornada também ao discípulo: fica para uma próxima rodada; por ora é uma ferramenta de acompanhamento do líder.

## Consequências

- Uma etapa nova é uma linha em `JOURNEY_STEPS`.
