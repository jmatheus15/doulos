# 0045. Pauta e registro do encontro

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O líder preparava o encontro de cabeça e não guardava o que foi estudado ou decidido. Juntar pedidos, reflexões marcantes e aniversários antes do encontro tomava tempo.

## Decisão

- **Registro**: a presença (`Attendance`) ganha `summary`, com até 2000 caracteres sobre o que o grupo estudou e decidiu. Marcar a presença de novo sem mandar o registro não apaga o que foi escrito.
- **Destaque**: `PUT /api/devotionals/:id/highlight` deixa o líder marcar uma reflexão para comentar no encontro. Só o líder vê o destaque. Reflexão privada não pode ser destacada (**404**).
- **Pauta** (`GET /api/leader/agenda`), só para o líder:
  - o próximo encontro;
  - o encontro anterior, com o registro e quem faltou (só quem já estava no grupo);
  - os pedidos abertos, separados em "do grupo", para orar juntos, e "só para o líder", para orar sem ler em voz alta;
  - as reflexões destacadas nos últimos 30 dias;
  - as lições concluídas nos últimos 7 dias, com quem concluiu;
  - os aniversários.
- A tela lembra o líder de pedir licença antes de ler uma reflexão em voz alta.

## Alternativas consideradas

- O discípulo autorizar cada reflexão para o encontro: mais um passo no devocional de todo dia, para algo que o líder resolve com uma pergunta.
- Mostrar a pauta ao grupo: os pedidos "só para o líder" e os destaques precisam continuar privados.

## Consequências

- A pauta é montada na hora, sem guardar nada novo além do destaque e do registro.
