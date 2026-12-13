# 0041. Caixa "Para responder" do líder

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Para saber o que mudou no grupo, o líder precisava abrir discípulo por discípulo. Reflexões novas, pedidos atualizados e respostas da trilha ficavam espalhados, e era fácil deixar alguém sem resposta.

## Decisão

- Campo `leaderSeen` em `Devotional`, `Prayer` e `LessonProgress`. A caixa (`getInbox`, em `src/lib/services/leader-today.ts`) mostra o que tem `leaderSeen` diferente de `true` e mudou nos **últimos 14 dias**, até 50 itens, do mais novo para o mais antigo:
  - **reflexões** sem resposta nem amém. Reflexão privada **nunca** entra;
  - **pedidos** novos, atualizados ou marcados como respondidos;
  - **lições** concluídas ou com a resposta editada.
- O item **volta** para a caixa quando o discípulo muda algo: edita a reflexão, atualiza ou responde o pedido, edita a resposta da lição.
- O item **sai** da caixa quando o líder age:
  - responde, diz amém ou destaca a reflexão;
  - toca em "Estou orando" no pedido;
  - toca em **Visto** (`PUT /api/leader/inbox/seen` com `{ kind, id }`), ou em "tudo visto" (`{ all: true }`).
- Segurança: só itens de discípulos do próprio grupo. O id passa pelo Zod (24 hexadecimais), e um item de outro grupo ou uma reflexão privada respondem **404**.
- Dados antigos sem o campo contam como não vistos, mas a janela de 14 dias impede que o histórico inteiro apareça de uma vez. Reflexões que já tinham resposta ou amém não entram.

## Alternativas consideradas

- Uma data "visto até" por líder: um item antigo atualizado ficaria escondido, e não daria para marcar itens um a um.
- Uma coleção de notificações: duplicaria os dados e precisaria de limpeza.
- Mostrar tudo sem marcação: é o que já existia, espalhado nas páginas dos discípulos.

## Consequências

- Cada escrita do discípulo nesses três modelos precisa zerar `leaderSeen`; os pontos estão comentados com este ADR.
- Um grupo muito ativo pode passar de 50 itens. Nesse caso o "tudo visto" limpa a caixa.
