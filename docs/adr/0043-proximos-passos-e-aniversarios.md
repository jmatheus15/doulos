# 0043. Próximos passos e aniversários

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O líder anotava conversas, mas não tinha como lembrar de voltar a falar sobre elas. Datas importantes, como aniversários, dependiam da memória dele.

## Decisão

- **Próximo passo**: a anotação ganha `followUpOn` (de hoje até um ano) e `doneAt`.
  - O painel Hoje lista os passos atrasados e os dos próximos 7 dias.
  - `PATCH /api/leader/disciples/:id/notes/:noteId` com `{ done }` marca o passo como feito ou o reabre.
  - Só o próprio líder altera as anotações dele; caso contrário, **404**.
- **Aniversário**: o campo `birthDate` (YYYY-MM-DD) é opcional e o discípulo informa em Minha conta (`PATCH /api/me`; `""` apaga).
  - Só o líder vê, e a data entra no "Baixar meus dados".
  - O painel mostra os aniversários dos próximos 14 dias.
  - No dia, o cron das 20h avisa o líder.
  - Quem nasceu em 29/02 comemora em 28/02 nos anos que não são bissextos.

## Alternativas consideradas

- Lembretes como entidade separada: a anotação já é o contexto da conversa, então a data fica nela.
- Mostrar a idade: não ajuda no cuidado e expõe mais do que o necessário.

## Consequências

- A data de nascimento é um dado pessoal a mais. Ela é opcional, sai no export e é apagada junto com a conta.
