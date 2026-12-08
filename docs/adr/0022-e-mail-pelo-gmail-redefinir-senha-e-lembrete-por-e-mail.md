# 0022. E-mail pelo Gmail: redefinir senha e lembrete por e-mail

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto

O grupo precisava de "esqueci minha senha" e de lembrete por e-mail (pedido na fase de lembretes, ADR 0019). Serviços como Resend ou SendGrid exigem um domínio próprio verificado, e o projeto não tem domínio: o endereço é `doulos-sigma.vercel.app`.

## Decisão

- **Envio pelo Gmail** com nodemailer (`src/lib/mail.ts`): uma conta Gmail do grupo com verificação em duas etapas e uma "senha de app". Variáveis `GMAIL_USER` e `GMAIL_APP_PASSWORD`; sem elas, o e-mail fica desligado e o resto do app funciona.
  - Só texto puro, sem HTML: nada do usuário vira marcação no e-mail.
  - Os links usam `NEXTAUTH_URL`, nunca o cabeçalho `Host` da requisição (evita o envenenamento do link de senha).
- **Redefinir senha** (`src/lib/services/password-reset.ts`):
  - `POST /api/password-resets { email }` sempre responde 204, exista ou não a conta (enumeração). Sem Gmail configurado responde 503 para qualquer e-mail.
  - O token tem 32 bytes aleatórios; o banco guarda só o SHA-256 dele (`resetTokenHash`, `select: false`), com validade de 1 hora.
  - Um pedido a cada 2 minutos por conta, para o app não servir para lotar a caixa de alguém.
  - Se o Gmail falhar, a resposta continua 204 e o pedido fica liberado para tentar de novo.
  - `POST /api/password-resets/confirm { token, password }` troca a senha (mesmas regras do cadastro), apaga o token (uso único) e desbloqueia a conta presa pela força bruta.
- **Lembrete por e-mail:** opcional, por discípulo (`User.emailReminders`, ligado em `PATCH /api/me`). O cron das 20h (ADR 0019) manda push e e-mail; cada canal só roda se estiver configurado, e sem nenhum responde 503.

## Alternativas consideradas

- Resend/SendGrid/Mailgun: entregam melhor, mas pedem domínio próprio. Rejeitado por enquanto; basta trocar o transporte em `src/lib/mail.ts` se o grupo comprar um domínio.
- Token de senha em JWT (sem guardar no banco): não dá para garantir uso único. Rejeitado.
- Enviar o e-mail depois da resposta (`after()`), para o tempo de resposta não revelar quem tem conta: o cadastro já revela (409 "E-mail já cadastrado"), então o ganho seria nulo. Rejeitado (KISS).

## Consequências

- O limite do Gmail (cerca de 500 e-mails por dia) sobra para um grupo de discipulado.
- E-mails do Gmail pessoal podem cair no spam no começo; vale pedir ao grupo para marcar como "não é spam".
- Trocar a senha não derruba sessões já abertas em outros aparelhos (o JWT continua valendo até expirar); fica como melhoria futura.
- A senha de app é cadastrada pelo dono da conta Gmail direto na Vercel; ela não passa pelo código nem pelo repositório.
