# 0054. A jornada vista pelo discípulo

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O líder marca as etapas da jornada de cada discípulo (ADR 0044), mas só ele as via. A jornada é sobre a pessoa e já saía na exportação de dados dela. Mostrá-la ao discípulo é um retorno do acompanhamento.

## Decisão

- `GET /api/me` (`AccountDTO.journey`) traz as etapas marcadas, com a data.
- A página **Trilha** do discípulo ganha "Sua jornada": as quatro etapas, com a data das que já foram marcadas e "Ainda pela frente" nas outras. A trilha ensina; a jornada mostra os passos dados.
- Quando o líder marca uma etapa **nova**, o discípulo recebe uma notificação ("Uma nova etapa na sua jornada"). Corrigir a data de uma etapa já marcada não avisa de novo.
- Continua sendo só o líder quem marca. O discípulo vê, mas não edita.

## Alternativas consideradas

- O discípulo marcar as próprias etapas: a jornada perderia o valor de reconhecimento do líder. Rejeitado.
- Mostrar a linha do tempo inteira ao discípulo: ela inclui as visitas do líder e tem detalhes pensados para o acompanhamento. Fica só a jornada.

## Consequências

- A linha do tempo (ADR 0044) continua só para o líder.
