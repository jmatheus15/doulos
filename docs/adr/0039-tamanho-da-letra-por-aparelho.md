# 0039. Tamanho da letra por aparelho

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Parte do grupo lê com dificuldade a letra pequena do celular, principalmente no texto bíblico, nas reflexões e nas lições. Nem todo mundo sabe aumentar a fonte do sistema, e a tela de cada navegador faz isso de um jeito.

## Decisão

- Em Minha conta → Aparência, a opção **Tamanho da letra** tem **Normal** e **Grande**. Ela segue o mesmo caminho do tema (ADR 0036): fica no cookie `text` por aparelho, o layout raiz lê o cookie e põe a classe `text-large` no `<html>`, e a troca vale na hora, sem piscar.
- `html.text-large { font-size: 112.5% }`. Como os tamanhos do Tailwind são em rem, o app inteiro cresce junto: letra, espaços e botões. Os poucos tamanhos fixos em px dos textos de leitura passaram para rem, e um teste impede que voltem.
- O tema e o tamanho usam o mesmo componente `ChoiceGroup` (molécula). Ele segue o padrão de grupo de rádio: tem um nome visível, o Tab entra só na opção marcada e as setas trocam a escolha.

## Alternativas consideradas

- Três ou mais tamanhos: Normal e Grande resolvem o pedido. Mais opções só tornam a tela mais difícil de escolher.
- Aumentar só os textos de leitura: os botões e os rótulos ficariam pequenos para quem precisa de letra maior.
- Guardar no perfil (banco): como o tema, depende do aparelho, e não da pessoa.

## Consequências

- Tamanho novo em px não cresce com a opção; use rem ou as classes do Tailwind.
- Com a letra grande, as telas ficam mais longas; o roteiro `e2e/experiencia.spec.ts` confere que a página não fica mais larga que a tela.
