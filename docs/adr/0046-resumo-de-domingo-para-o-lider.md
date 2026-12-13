# 0046. Resumo de domingo para o líder

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

O painel só ajuda quem abre o app. Um líder ocupado precisa de um empurrão semanal com o que está pendente.

## Decisão

- No cron diário das 20h, se for **domingo** (fuso de Brasília), cada líder recebe "Sua semana no grupo" com os números do painel Hoje: itens para responder, pessoas que precisam de atenção, próximos passos e aniversários da semana, além do encontro, se for nos próximos 7 dias.
- O resumo vai por notificação e, se o e-mail do app estiver configurado, também por e-mail.
- O texto (`digestText`) **não leva nomes nem conteúdo**, porque aparece na tela de bloqueio. Se não houver nada pendente nem encontro, nada é enviado.
- No mesmo cron, todo dia, o líder recebe o aviso dos aniversários do dia.

## Alternativas consideradas

- Um segundo cron só para o resumo: o plano gratuito da Vercel limita os crons, e o das 20h já existe.
- Resumo diário: viraria ruído e acabaria ignorado.

## Consequências

- Falha no e-mail do resumo é registrada e não interrompe o envio para os outros líderes.
