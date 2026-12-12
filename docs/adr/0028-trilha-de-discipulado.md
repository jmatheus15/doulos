# 0028. Trilha de discipulado

- **Status:** Aceito
- **Data:** 2026-12-12

## Contexto

O app acompanhava o devocional de cada dia, mas não havia um caminho de crescimento: o que um novo discípulo deve aprender primeiro e em que ponto cada um está. O líder fazia isso de memória ou fora do app.

## Decisão

- **Conteúdo fixo no código** (`src/lib/trail.ts`): 4 etapas (Fundamentos, Oração, Palavra, Comunhão e serviço) com 3 lições cada. Cada lição tem uma passagem para ler, um texto curto e uma pergunta.
  - Os textos são originais. Da Bíblia, só a referência: cada um lê na versão que usa, e não há texto bíblico com direitos autorais no código.
  - Os slugs vêm de uma lista fixa; qualquer outro é 404, sem consulta ao banco com o valor da URL.
- **Progresso** em `LessonProgress { user, lesson, answer, completedAt }`, único por discípulo e lição. Concluir é responder a pergunta (de 3 a 2000 caracteres); responder de novo edita e mantém a data.
- **Sem trava de ordem:** a trilha sugere a primeira lição pendente, mas qualquer lição pode ser aberta. A ordem é um guia, não uma barreira.
- **API do discípulo:** `GET /api/trail`, `GET/PUT /api/trail/lessons/:slug`.
- **Líder:** vê o progresso, a etapa atual e as respostas em `GET /api/leader/disciples/:id` (`trail`), e recebe um aviso na primeira conclusão de cada lição (ADR 0027), sem a resposta na notificação.
- As respostas aparecem para o líder, como as reflexões sem "só para mim"; a lição avisa isso.
- Apagar a conta apaga o progresso.

## Alternativas consideradas

- Trilhas criadas pelo líder no app: editor, versões e moderação de conteúdo para uma necessidade que hoje é de uma trilha só. Rejeitado por ora; o formato em `trail.ts` já é o que um editor gravaria no banco.
- Lições travadas em ordem: frustra quem quer revisar ou pular uma lição que já domina. Rejeitado.
- Resposta privada como na reflexão: a resposta é o material da conversa de discipulado. Rejeitado por ora.

## Consequências

- Mudar o texto de uma lição é um deploy. Mudar o slug quebra o progresso de quem já concluiu: os slugs não mudam.
- Uma quinta aba no celular para o discípulo (Hoje, Diário, Trilha, Oração, Conta).
