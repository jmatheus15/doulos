# 0048. Teste de UX e UI repetível

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O app cresceu rodada após rodada, mas ninguém tinha olhado o site inteiro de uma vez: todas as telas, nos dois temas, com letra grande, no celular e no computador, com um grupo grande e um grupo vazio. Os testes de ponta a ponta conferem fluxos, não aparência nem ergonomia.

## Decisão

- **Auditoria automática** `npm run ux:audit` (`ux/auditoria.spec.ts`, `playwright.ux.config.ts`), fora da CI porque leva cerca de 4 minutos e serve para revisão.
  - Ela passa pelas 18 telas em 4 versões e por um grupo de estresse e um grupo vazio, criados no banco local.
  - A saída fica em `ux-report/` (fora do git): uma captura por tela e `metrics.json` com:
    - largura da página e título principal;
    - alvos de toque pequenos e letras menores que 12 px;
    - textos cortados e tamanho da página em telas;
    - foco do teclado e o que aparece sem rolar.
- **Relatório** em `docs/ux/teste-ux-ui-2026-12.md`, com os achados, as heurísticas de Nielsen, a gravidade e o que foi feito. O roteiro para testar com pessoas do grupo fica em `docs/ux/roteiro-teste-com-pessoas.md`.
- **Regras que saíram do teste** e valem daqui para frente:
  - todo botão tem pelo menos 40 px no celular (`pointer-coarse:min-h-10` em `buttonVariants`);
  - texto escrito pelas pessoas quebra em qualquer ponto (`wrap-anywhere`), para não alargar a página;
  - listas longas no painel mostram poucos itens por vez, com "Mostrar mais";
  - foco visível com contorno, não só com troca de fundo;
  - toda tela tem um título principal;
  - nada de texto menor que 12 px.

## Alternativas consideradas

- Teste visual com comparação de imagens (snapshots): quebra a cada mudança de texto ou cor e não diz o que está errado.
- Só a revisão manual: não se repete e não pega o grupo de 30 pessoas.
- Colocar a auditoria na CI: dobraria o tempo da CI. As regras críticas (axe e largura) já estão nos testes de ponta a ponta.

## Consequências

- Tela nova entra na lista de `ux/auditoria.spec.ts`.
- A auditoria grava usuários `@estresse.test` no banco local. O `npm run seed` limpa tudo.
