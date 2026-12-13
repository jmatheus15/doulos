# 0038. Avisos curtos com "Desfazer"

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Apagar um pedido de oração ou uma anotação do líder abria a janela de confirmação do navegador. No celular, ela é feia, interrompe o fluxo e o toque no "OK" vira automático. Marcar um pedido como respondido sem querer também não tinha volta fácil.

## Decisão

- Um aviso por vez no rodapé: a store `useToast` (`src/store/toast.ts`, Zustand, só estado de interface) e o organismo `Toaster`. Ele fica na `AppShell`, acima da barra de abas no celular, e é anunciado por `role="status"`.
- **Apagar com Desfazer** (`useUndoableDelete`):
  - O item some na hora: o `<li>` se esconde com `has-data-removing:hidden`, sem mudar a estrutura das listas.
  - O `DELETE` só vai quando o aviso some: depois de 6 s, ao fechar o aviso, ao chegar outro aviso ou ao sair da página (`pagehide`).
  - **Desfazer** cancela, e nada vai ao servidor.
  - Se o servidor recusar, o item volta e o aviso mostra o erro.
- O `DELETE` vai com `keepalive` (`src/lib/api/client.ts`), para chegar mesmo se a página fechar logo em seguida.
- **Marcar como respondido** mostra "Glória a Deus!" com Desfazer. Aqui a ação já foi feita, e o Desfazer reabre o pedido.
- Acessibilidade:
  - o foco vai para o **Desfazer**, porque o botão de apagar sumiu junto com o item;
  - o aviso não some enquanto o dedo, o mouse ou o foco estiverem nele;
  - tem um botão de fechar.
- Continuam com confirmação as ações que não dá para segurar alguns segundos sem confundir: apagar a conta (pede a senha), tirar um discípulo do grupo e apagar uma lição criada pelo líder.

## Alternativas consideradas

- Sonner ou outra biblioteca de avisos: mais uma dependência para um aviso por vez e um botão.
- Apagar na hora e recriar no Desfazer: precisaria de rotas de restauração e perderia quem estava orando e as atualizações do pedido.
- Trocar as mensagens de "salvo" que já existem nos formulários por avisos: elas já ficam ao lado do botão e não somem, o que é melhor para quem lê devagar.

## Consequências

- Quem fecha o navegador à força nos 6 segundos pode não apagar. Nesse caso o item reaparece, e nada se perde.
- Outra exclusão de item de lista pode usar o mesmo hook, com `data-removing` no item.
