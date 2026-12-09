# 0026. Sessões derrubadas na troca de senha, "estou orando" e próximo encontro

- **Status:** Aceito
- **Data:** 2026-12-09

## Contexto

Três pendências do mesmo ciclo:
- Trocar ou redefinir a senha não encerrava sessões já abertas (o JWT continuava valendo até expirar, ADR 0022). Quem roubou a senha seguia logado.
- O mural de oração não dizia ao autor que alguém estava orando por ele.
- O grupo combinava o encontro fora do app.

## Decisão

- **Versão da sessão:** `User.sessionVersion` (começa em 0) vai no JWT no login e na sessão (`session.version`). `findSessionUser` (chamado em toda página e rota, ADR 0018) recusa versão diferente. Trocar a senha (`changePassword`) ou redefini-la por e-mail (`resetPassword`) soma 1: todas as sessões abertas caem, inclusive a atual, e o app pede para entrar de novo com a senha nova. Tokens antigos sem versão valem como 0, então ninguém é deslogado por este deploy.
- **"Estou orando por você":** `Prayer.prayingBy` guarda quem tocou no botão. `PUT /api/prayers/:id/praying { "praying": true | false }`.
  - Discípulo: só pedidos do mural (`visibility: "group"`) do próprio grupo. Líder: qualquer pedido dos seus discípulos. Fora disso, 404 (IDOR).
  - Cada pedido devolve `praying` (nomes de quem está orando) e `prayingByMe`. O autor vê "Bruno e Pr. Marcos estão orando por você"; quem ora vê o botão marcado.
  - Apagar a conta tira a pessoa dessas listas.
- **Próximo encontro:** fica no documento do líder (`User.meeting = { date, time, place }`), como a leitura do grupo (ADR 0021).
  - `GET /api/meeting` (o grupo de quem pede), `PUT/DELETE /api/leader/meeting` (líder).
  - Data válida a partir de hoje, horário `HH:MM`, local de 2 a 120 caracteres. Depois do dia, o encontro some sozinho.
  - A busca do líder do grupo (`groupLeader`) é a mesma da leitura do grupo.

## Alternativas consideradas

- Lista de sessões no banco com "sair de todos os aparelhos": mais tabela e mais telas para o mesmo efeito. Rejeitado (KISS).
- Manter a sessão atual ao trocar a senha (renovando o JWT): exige o fluxo de atualização do NextAuth no cliente; entrar de novo é o padrão que o usuário já conhece. Rejeitado.
- Contador anônimo em vez de nomes: os nomes são o que conforta ("o Bruno está orando por mim") e só circulam dentro do grupo. Rejeitado.
- Encontros com histórico e presença: ninguém pediu ainda; vira coleção própria quando pedirem.

## Consequências

- Depois de trocar a senha, a pessoa entra de novo em todos os aparelhos.
- Quem ora por um pedido aparece com o nome para o autor e para quem vê o pedido (o grupo, no mural; o líder, nos "só para o líder").
