# 0012. Privacidade: reflexão privada e visibilidade dos pedidos

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Reflexões espirituais e pedidos de oração são pessoais. O líder deve acompanhar, mas o discípulo precisa poder guardar algo só para si.

## Decisão

- Devocional com `private`: o líder vê que o dia foi feito (conta para a sequência), mas `passage` e `reflection` são apagados no servidor antes de sair. Ninguém responde uma reflexão privada.
- Pedido de oração com `visibility`: `leader` (padrão) ou `group` (aparece no mural do grupo). Pedidos antigos sem o campo contam como `leader`.
- O líder vê todos os pedidos do grupo, marcados "Só para você" quando forem `leader`.

## Alternativas consideradas

- Visibilidade "pública" (fora do grupo): sem caso de uso. Rejeitado.

## Consequências

- Testes garantem que conteúdo privado nunca aparece na resposta do líder nem no mural.
