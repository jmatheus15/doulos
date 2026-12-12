# 0029. Presença nos encontros e plano de leitura por capítulos

- **Status:** Aceito
- **Data:** 2026-12-12

## Contexto

O líder já marcava o próximo encontro (ADR 0026) e definia uma passagem para o grupo (ADR 0021). Faltavam duas coisas do dia a dia: saber quem foi a cada encontro e acompanhar um livro inteiro sem trocar a passagem todo dia.

## Decisão

- **Presença:** coleção `attendances { leader, date, present: [discípulos] }`, uma lista por líder e data.
  - O formulário aparece para o líder quando o encontro marcado já chegou (hoje ou antes) e mostra a lista já marcada. `GET/PUT /api/leader/attendance`.
  - A data precisa ser válida e não pode ser futura. A lista só aceita discípulos do próprio grupo: qualquer outro id responde 422 e nada é gravado (IDOR). Ids repetidos contam uma vez.
  - A página do discípulo mostra os últimos 8 encontros com presença marcada (`attendance` em `GET /api/leader/disciples/:id`).
  - Sair do grupo ou apagar a conta tira a pessoa das listas. O líder apagar a conta apaga as listas dele.
- **Plano de leitura por capítulos:** a leitura do grupo aceita `{ "book": "João" }` no lugar de `{ "passage": ... }`.
  - Um capítulo por dia, começando no dia em que o líder escolheu: o dia N mostra "João N" ("Salmo N" nos Salmos), e a passagem já vem sugerida no devocional, como antes.
  - A tabela dos 66 livros e seus capítulos fica em `src/lib/bible.ts`; um livro fora da lista é 422.
  - Depois do último capítulo, a leitura some sozinha. Trocar para uma passagem livre apaga o plano.

## Alternativas consideradas

- Guardar cada encontro como documento próprio (agenda com histórico): a presença já guarda as datas que importam, e o próximo encontro continua no líder. Rejeitado (KISS).
- Plano com capítulos por dia configuráveis ou começando no meio do livro: ninguém pediu. Rejeitado por ora.
- Calendário de leitura anual pronto (Bíblia em um ano): exige tabela de 365 leituras. Fica para quando o grupo pedir.

## Consequências

- Encontros sem presença marcada não aparecem no histórico.
- Se o líder escolher outro livro, o plano recomeça do capítulo 1 a partir daquele dia.
