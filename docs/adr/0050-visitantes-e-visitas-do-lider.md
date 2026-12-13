# 0050. Visitantes do encontro e visitas do líder

- **Status:** Aceito
- **Data:** 2026-12-13

## Contexto

Duas partes do acompanhamento ficavam fora do app:

- **Visitantes**: quem vem ao encontro e ainda não está no Doulos. Uma palavra do líder depois da primeira visita faz diferença, mas não havia onde lembrar de quem veio.
- **Visitas às casas**: o líder visita os discípulos, mas não sabia quem estava há mais tempo sem receber visita, nem tinha a agenda num lugar só.

## Decisão

- **Visitante** (`Visitor`): nome, quem convidou, anotação, os dias em que veio (`visits`), situação (`active`, `joined`, `archived`) e `contactedAt`.
  - **Sem telefone**, como no ADR 0025: a mensagem abre o WhatsApp e o líder escolhe o contato. O convite para o app leva o código do grupo e o endereço do cadastro.
  - "Já falei" (`PATCH { contacted: true }`) grava `contactedAt`. Quando o visitante volta, a marca é apagada e o painel lembra de novo.
  - Arquivado que volta a vir passa a ser acompanhado de novo.
  - Rotas: `GET/POST /api/leader/visitors`, `PATCH/DELETE /api/leader/visitors/:id` e `PUT /api/leader/visitors/:id/visits { date, came }`.
- **Visita do líder** (`Visit`): discípulo, data, horário opcional e anotação privada. Data futura é **agenda**; hoje ou antes, **visita feita**. Não há um campo "feita" a mais: se a visita não aconteceu, o líder apaga.
  - Só para discípulos do próprio grupo (**404** para os outros).
  - Rotas: `GET/POST /api/leader/visits` e `PATCH/DELETE /api/leader/visits/:id`.
  - O painel lista primeiro quem nunca recebeu visita, depois quem está há mais tempo sem visita e, no fim, quem já tem visita marcada.
  - A visita feita entra na linha do tempo do discípulo (ADR 0044) como "Recebeu sua visita", sem a anotação.
- **Onde aparece**:
  - página **Visitas** (`/lider/visitas`), na aba Grupo;
  - **painel Hoje**: visitas dos próximos 7 dias e visitantes que vieram nos últimos 14 dias e ainda esperam uma palavra (`LeaderToday.visits` e `visitors`);
  - **resumo de domingo**: só as contagens, sem nomes;
  - **atalhos**: "Teve visitante?" na presença do encontro (a data já vai preenchida) e "Marcar visita" na ficha do discípulo.
- **Dados pessoais**:
  - a exportação do líder leva os visitantes e as visitas;
  - apagar a conta do líder apaga os dois;
  - tirar o discípulo do grupo, ele trocar de grupo ou apagar a conta apaga as visitas sobre ele, como as anotações (ADR 0021).

## Alternativas consideradas

- Guardar o telefone do visitante para abrir a conversa direto: é o dado pessoal de alguém que nem tem conta no app. Rejeitado pelo mesmo motivo do ADR 0025.
- Transformar o visitante em discípulo automaticamente quando ele se cadastra: exigiria casar nome e e-mail de pessoas diferentes. O líder marca "Entrou no grupo".
- Mostrar ao discípulo a visita marcada: o combinado é feito pessoalmente, e um aviso a mais no app pouco ajuda. Fica para quando o grupo pedir.

## Consequências

- A anotação da visita, como a anotação do líder, nunca sai para o discípulo.
- O app não avisa o líder no dia da visita por notificação: ela aparece no painel Hoje e no resumo de domingo.
