# 0013. Sistema visual: "o caderno da hora silenciosa"

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

A primeira versão usava o visual padrão do shadcn (cartões iguais, fonte genérica). O app é usado no celular, todo dia, num momento de leitura e oração.

## Decisão

- Cores: índigo da madrugada `#3B2F8F` (primária), tinta `#1E1B3A`, fundo `#F7F6FB`, âmbar `#E8930C` só para constância (`flame`), verde `#2F7D5B` para "feito" (`leaf`).
- Tipos: Bricolage Grotesque na interface; Literata só para o que é "palavra" (versículo e reflexões).
- O elemento marcante é o check do dia: uma chama grande que acende. O resto fica quieto.
- O diário é uma linha do tempo (é uma sequência de dias); cartões só para objetos (pedidos de oração).
- Mobile primeiro, foco visível, contraste AA, `prefers-reduced-motion`.

## Alternativas consideradas

- Fundo creme com serifa e destaque terracota: padrão genérico de interfaces geradas. Rejeitado.

## Consequências

- Tokens em `globals.css`; regras em `.claude/rules/frontend.md`.
