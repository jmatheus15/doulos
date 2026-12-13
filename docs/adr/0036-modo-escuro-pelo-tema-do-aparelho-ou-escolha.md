# 0036. Modo escuro pelo tema do aparelho ou por escolha

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Muita gente faz o devocional à noite, com o celular no escuro. O app só tinha o tema claro. A regra do projeto proíbe `dangerouslySetInnerHTML`, e com ele o truque comum de um script no `<head>` para aplicar o tema antes de a página aparecer.

## Decisão

- **Três opções** em Minha conta → Aparência: **Automático** (padrão, segue o aparelho), **Claro** e **Escuro**. A escolha vale por aparelho e fica no cookie `theme` (`light` ou `dark`, um ano). Não vai para o banco.
- **Sem piscar:** o layout raiz lê o cookie no servidor e põe a classe `light` ou `dark` no `<html>`. No modo automático não há classe, e o CSS decide pela `prefers-color-scheme`.
- **Uma variante `dark` só** (`globals.css`). Vale para `html.dark` ou para o aparelho escuro sem `html.light`. Os componentes do shadcn com `dark:` e a paleta usam a mesma regra.
- **Paleta noturna** no próprio `:root` com `@variant dark`, sem duplicar seletores: fundo `#12101f`, índigo claro `#a99cf0` como primária, a chama e a folha um pouco mais claras. As cores continuam sendo os tokens do ADR 0013, só com valores de noite.
- **Barra de status do celular:** `generateViewport` usa a cor do tema escolhido ou, no automático, duas `theme-color` com `media`.
- Ao trocar, `applyTheme` (`src/lib/theme.ts`) grava o cookie e troca a classe na hora; `router.refresh()` atualiza a cor da barra.

## Alternativas consideradas

- `next-themes`: injeta um script inline e é mais uma dependência para o que um cookie resolve.
- Só seguir o aparelho, sem escolha: quem quer o app escuro com o celular claro, ou o contrário, ficaria sem opção.
- Guardar no perfil (banco): o tema é do aparelho (o celular à noite, o computador de dia), não da pessoa.
- `light-dark()` do CSS: não funciona em iPhones com iOS anterior ao 17.5, e as cores quebrariam por inteiro.

## Consequências

- Ler o cookie no layout raiz deixa todas as páginas dinâmicas. Elas já eram, por causa da sessão.
- Cor nova precisa de valor para a noite no bloco `@variant dark`; cor fixa fora dos tokens (como `bg-emerald-50`) não troca de tema.
