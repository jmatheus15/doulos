# 0030. Exportar meus dados e boas-vindas do primeiro acesso

- **Status:** Aceito
- **Data:** 2026-12-12

## Contexto

Antes de entregar o app ao grupo, faltavam duas coisas:
- Quem escreve um diário espiritual quer guardar o que escreveu, e a LGPD garante o acesso e a portabilidade dos próprios dados.
- Quem acaba de se cadastrar caía direto na tela Hoje, sem saber da sequência com folga, da oração, da trilha e das notificações.

## Decisão

- **Exportar meus dados:** `GET /api/me/export` (qualquer perfil, só os dados de quem pede) devolve um arquivo para baixar.
  - Padrão: texto simples (`.txt`), que abre em qualquer celular: diário com a resposta e o amém do líder, pedidos de oração e respostas da trilha. Para o líder, também as anotações que escreveu.
  - `?format=json`: os mesmos dados estruturados, para levar a outro sistema.
  - Inclui as reflexões "só para mim" (são da própria pessoa). Nunca inclui senha, tokens ou dados de outra pessoa. `Cache-Control: no-store`: dado pessoal não fica em cache no caminho.
  - Para devolver um arquivo, o `route()` da API passa a deixar passar um `Response` pronto.
- **Boas-vindas:** `User.onboardedAt`. Na primeira visita à tela inicial (Hoje ou painel), aparece uma sequência curta de telas, diferente para discípulo e líder. A última tela tem o botão de notificações e o de instalar o app.
  - "Pular" ou "Começar" grava `PATCH /api/me { "onboarded": true }` e as telas não voltam. Só `true` é aceito.
  - Contas de demonstração do seed já vêm com as boas-vindas vistas.

## Alternativas consideradas

- PDF do diário: exige biblioteca de geração de PDF e acerta mal a acentuação e as quebras de linha em textos longos; o texto simples abre em qualquer lugar e pode ser impresso. Rejeitado por ora.
- Tour com balões apontando para cada botão: frágil a qualquer mudança de layout e ruim no celular. Rejeitado.
- Guardar "visto" só no navegador (localStorage): voltaria a aparecer em outro aparelho. Rejeitado.

## Consequências

- Quem já usava o app antes desta versão vê as boas-vindas uma vez.
- Todo dado novo que o app guardar deve entrar na exportação (`src/lib/services/export.ts`).
