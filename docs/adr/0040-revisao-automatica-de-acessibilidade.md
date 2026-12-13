# 0040. Revisão automática de acessibilidade

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

A regra do frontend pede foco visível, `aria-*` nos controles customizados e contraste AA, mas ninguém conferia isso de forma sistemática. Com o modo escuro (ADR 0036), cada cor passou a ter dois valores, e é fácil errar o contraste num deles.

## Decisão

- O roteiro `e2e/acessibilidade.spec.ts` usa o `@axe-core/playwright` (dependência de desenvolvimento, da Deque). Ele audita cada tela pelas regras WCAG 2.0, 2.1 e 2.2, níveis A e AA, no tema **claro** e no **escuro**:
  - **telas públicas:** entrar, cadastro e esqueci a senha;
  - **discípulo:** hoje, diário, trilha, lição, oração e conta;
  - **líder:** painel, discípulo, relatório, trilha, nova lição, oração e conta.
- Qualquer violação reprova o roteiro, com a tela, o tema, a regra e o elemento na mensagem. Ele roda junto com os outros testes de ponta a ponta, na CI e em `npm run e2e`.
- Os problemas que o axe encontrou na primeira rodada foram corrigidos no código. A lista está no README.

## Alternativas consideradas

- Lighthouse: dá uma nota por página, e não uma lista de falhas que reprova a CI; é mais lento para várias telas e dois temas.
- `jest-axe` nos testes de unidade: roda sem CSS, então não confere contraste, que é o principal risco do modo escuro.
- Só revisão manual: não pega a regressão de amanhã.

## Consequências

- O axe não substitui testar com leitor de tela e teclado de verdade: ele acha cerca de metade dos problemas possíveis.
- Tela nova precisa entrar na lista do roteiro.
