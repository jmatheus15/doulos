# 0031. Atualizações no pedido de oração

- **Status:** Aceito
- **Data:** 2026-12-12

## Contexto

Um pedido de oração muda com o tempo ("minha avó saiu da UTI"), mas o app só tinha "Deus respondeu". Quem estava orando não sabia como o pedido estava, nem ficava sabendo quando Deus respondia.

## Decisão

- **Atualizações:** `Prayer.updates = [{ text, createdAt }]`, da mais antiga para a mais nova. Só o autor escreve: `POST /api/prayers/:id/updates { "text": ... }` (de 3 a 500 caracteres). Pedido de outra pessoa ou id inválido é 404 (IDOR).
  - Até 20 atualizações por pedido, para o documento não crescer sem limite. A partir daí, 422.
  - Quem vê o pedido vê as atualizações: o grupo no mural e o líder, inclusive nos "só para o líder".
  - Sem edição nem exclusão de uma atualização. Para corrigir, o autor escreve outra ou apaga o pedido.
- **Avisos (ADR 0027):** quem está orando pelo pedido, menos o autor, recebe:
  - "Ana Clara atualizou um pedido de oração", a cada atualização;
  - "Deus respondeu o pedido de Ana Clara!", na primeira vez que o pedido é marcado como respondido. Reabrir e responder de novo não repete.

  O líder abre a tela de oração dele e o discípulo, o mural. O texto da atualização não vai na notificação.
- As atualizações entram na exportação de dados do autor (ADR 0030).

## Alternativas consideradas

- Comentários de todos no pedido (conversa): vira chat, e o app não quer substituir o grupo de WhatsApp. Rejeitado.
- Editar o texto do pedido: perde a história ("pela saúde da minha avó" → "saiu da UTI" → "Deus respondeu"). Rejeitado.

## Consequências

- O cartão do pedido mostra a linha do tempo de atualizações; pedidos antigos continuam sem nenhuma.
