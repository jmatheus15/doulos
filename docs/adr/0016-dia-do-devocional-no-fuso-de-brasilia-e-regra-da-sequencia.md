# 0016. Dia do devocional no fuso de Brasília e regra da sequência

- **Status:** Aceito (a regra de quebra da sequência foi revista no 0020)
- **Data:** 2026-11-28

## Contexto

O servidor roda em UTC na Vercel; um devocional feito às 22 h de Brasília cairia no dia seguinte.

## Decisão

- O dia é `YYYY-MM-DD` no fuso `America/Sao_Paulo` (`dayKey()` em `src/lib/dates.ts`); um devocional por dia por discípulo (índice único), salvar de novo edita.
- Sequência atual conta até hoje, ou até ontem se hoje ainda não foi feito (não zera de manhã cedo).

## Alternativas consideradas

- Fuso do navegador do usuário: o servidor não teria como validar. Rejeitado.

## Consequências

- Todos os discípulos seguem o mesmo relógio (o grupo é do Brasil).
