# 0033. Editor da trilha pelo líder

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

A trilha de discipulado (ADR 0028) é fixa no código: 4 etapas e 12 lições iguais para todos os grupos. Cada líder conduz o grupo do seu jeito e quer adaptar o texto e as perguntas, ou acrescentar lições.

## Decisão

- **Modelo `TrailLesson`** (`leader`, `slug`, `stage`, `custom`, `title`, `passage`, `text[]`, `question`), único por `{ leader, slug }`:
  - Com o slug de uma lição original e `custom: false`, substitui o conteúdo dela **só no grupo daquele líder**.
  - Com `custom: true`, é uma lição nova, no fim da etapa escolhida, em ordem de criação. O slug é o título simplificado com um sufixo aleatório (`jejum-e-oracao-a1b2c3`), que nunca colide com outra lição.
- **`groupTrail(leaderId)`** (`src/lib/services/trail.ts`) monta a trilha do grupo: originais (adaptadas ou não) mais as novas. Tudo o que lia `TRAIL` direto passa por ela: a trilha e a lição do discípulo, o progresso no detalhe do discípulo e a exportação de dados. Sem grupo, vale a trilha original.
- **API do líder:**

  | Rota | O que faz |
  | --- | --- |
  | `GET /api/leader/trail` | Etapas com o conteúdo completo e as marcas `edited` e `custom` |
  | `POST /api/leader/trail/lessons` | `{ stage, title, passage, text: [...], question }` cria uma lição nova (201) |
  | `PUT /api/leader/trail/lessons/:slug` | Adapta uma original ou edita uma nova |
  | `DELETE /api/leader/trail/lessons/:slug` | Original: volta ao texto original. Nova: sai da trilha |

  Lição nova de outro líder responde 404 (IDOR).
- **Limites:** até 30 lições novas por líder; de 1 a 8 parágrafos de até 2000 caracteres; título até 80, pergunta até 300.
- **Respostas guardadas:** apagar uma lição nova não apaga as respostas dos discípulos. Elas continuam no "Baixar meus dados", com o título "Lição removida da trilha". O progresso é por slug, então adaptar uma original mantém quem já a concluiu.
- O conteúdo do líder é texto puro, renderizado pelo React (sem HTML).

## Alternativas consideradas

- Copiar a trilha inteira para cada líder no cadastro: as melhorias nas lições originais nunca chegariam aos grupos. Rejeitado.
- Esconder lições originais: não foi pedido. Fica para quando um grupo precisar.
- Editor com formatação (negrito, listas): exigiria sanitizar HTML. Os parágrafos simples bastam.

## Consequências

- O total da trilha muda por grupo ("3 de 13 lições").
- Um discípulo que troca de grupo passa a ver a trilha do novo líder. As respostas às lições novas do grupo antigo aparecem só na exportação.
- Apagar a conta do líder apaga as lições dele.
