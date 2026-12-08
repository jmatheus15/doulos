# 0021. Leitura do grupo e anotações privadas do líder

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

O líder queria que todos lessem a mesma passagem durante a semana, para render conversa no encontro. Também precisava registrar o que conversou com cada discípulo (situações, motivos de oração) sem depender da memória ou de outro app.

## Decisão

- **Leitura do grupo:** fica no próprio documento do líder (`User.reading = { passage, note, since }`). Existe uma leitura atual por grupo; definir outra substitui a anterior.
  - `GET /api/reading`: o líder recebe a sua; o discípulo, a do líder dele; sem grupo ou sem leitura, `null`.
  - `PUT /api/leader/reading` define (passagem de 2 a 120 caracteres, recado até 300). `DELETE /api/leader/reading` tira.
  - A tela de hoje do discípulo mostra a leitura e já sugere a passagem no campo "Passagem lida".
- **Anotações do líder:** coleção `notes` (`{ leader, disciple, text }`, `src/models/Note.ts`). Só o líder que escreveu lê.
  - `POST /api/leader/disciples/:id/notes` cria (até 2000 caracteres); `DELETE /api/leader/disciples/:id/notes/:noteId` apaga. A lista vem em `GET /api/leader/disciples/:id` (`notes`), que já é a tela onde elas aparecem.
  - Discípulo fora do grupo do líder, id inválido ou anotação de outro líder: **404** (IDOR, ADR 0009).
  - As anotações são apagadas quando a relação acaba: líder remove o discípulo, discípulo troca de grupo ou qualquer um dos dois apaga a conta.
  - Sem edição: anotação é registro de um momento; para corrigir, apaga e escreve de novo.

## Alternativas consideradas

- Coleção `readings` com histórico e plano de vários dias: ninguém pediu o histórico; um campo no líder resolve. Rejeitado (KISS); vira coleção se o grupo quiser planos longos.
- Manter as anotações quando o discípulo sai do grupo: o líder anterior não tem mais acesso pela regra do grupo, e guardar dado pessoal sem uso fere a privacidade. Rejeitado.

## Consequências

- Nada novo para o discípulo configurar; o líder define a leitura no painel do grupo.
- Toda consulta de anotação filtra por `{ leader, disciple }` e confere o discípulo no grupo antes de criar.
