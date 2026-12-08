# 0024. Navegação por abas no celular e Diário em tela própria

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

O grupo usa o Doulos no celular; o líder usa no celular e no computador (resumos, gráficos, cadastros). A navegação ficava em botões no topo, longe do polegar, e a tela Hoje acumulava formulário, constância, calendário do ano e diário: uma rolagem longa até o que importa no dia.

## Decisão

- **Celular (abaixo de `md`, 768 px):** barra de abas fixa no rodapé (`src/components/molecules/tab-bar.tsx`), com ícone e nome, a aba atual destacada (fundo arredondado e `aria-current="page"`).
  - Discípulo: Hoje, Diário, Oração, Conta. Líder: Grupo, Oração, Conta.
  - O cabeçalho mostra só o logo; "Sair da conta" passa para o fim de Minha conta.
  - Respeita a área do gesto de início do iPhone (`viewport-fit=cover` + `env(safe-area-inset-bottom)`), e o fim das páginas fica acima da barra.
- **Computador e tablet (`md` em diante):** navegação no cabeçalho, como antes, com o botão de sair. A barra de abas some.
- **Diário em tela própria** (`/discipulo/diario`): calendário do ano e reflexões (até 60). A tela Hoje fica com versículo, leitura do grupo, devocional e constância.
- O layout (servidor) manda o nome do ícone (`NavIcon`), não o componente: componentes não atravessam a fronteira servidor → cliente. `activeLink` e os tipos ficam em `src/lib/nav.ts`, usados pela barra e pelo cabeçalho.
- Ajustes de "app nativo": sem o clarão ao tocar (`-webkit-tap-highlight-color`), toque sem atraso (`touch-action: manipulation`), botões sem seleção de texto no toque longo, cor da barra de status igual ao fundo do cabeçalho (`#f7f6fb`). Campos já usam 16 px no celular (sem zoom no iPhone).

## Alternativas consideradas

- Menu sanduíche: esconde as 3 ou 4 telas atrás de um toque a mais. Rejeitado.
- Abas também no computador: desperdiça a tela larga que o líder usa para acompanhar o grupo. Rejeitado.
- Manter o diário na tela Hoje com "ver mais": a tela continuaria longa; com a aba, o diário fica a um toque. Rejeitado.

## Consequências

- O endereço antigo `/discipulo?diario=completo` deixa de existir (o diário completo está em `/discipulo/diario`).
- Toda tela nova da área logada precisa caber no espaço acima da barra (o `AppShell` já cuida do espaço no fim da página).
- Sensação de toque, áreas seguras e a barra com o teclado aberto só se confirmam num celular de verdade.
