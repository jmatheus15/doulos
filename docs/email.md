# E-mail do Doulos: passo a passo

O Doulos manda e-mail por uma conta Gmail do grupo (ADR 0022). Não precisa de domínio próprio. São três usos:

- **Esqueci minha senha:** o link de nova senha.
- **Lembrete diário por e-mail**, para quem ligar em "Minha conta".
- **Aviso de erro do app** (ADR 0035): chega na própria conta do Gmail, ou no `ALERT_EMAIL`, se você definir um.

Sem estas variáveis, o resto do app funciona normalmente e o e-mail fica desligado.

**Conta oficial do app:** `doulos735@gmail.com`. É o remetente de todos os e-mails e, sem `ALERT_EMAIL`, também recebe os avisos de erro. O passo 1 já foi feito; continue do passo 2.

## 1. Criar a conta Gmail

1. Abra https://accounts.google.com/signup e crie uma conta só para o app (a oficial é `doulos735@gmail.com`). Não use o seu Gmail pessoal: a senha de app dá acesso ao envio pela conta.
2. Guarde a senha da conta num lugar seguro. O Doulos nunca usa essa senha.

## 2. Ligar a verificação em duas etapas

1. Entre na conta nova e abra https://myaccount.google.com/signinoptions/two-step-verification
2. Ative com o seu celular. Sem isso, o Google não deixa criar senha de app.

## 3. Gerar a senha de app

1. Abra https://myaccount.google.com/apppasswords
2. Em "Nome do app", escreva `Doulos` e clique em **Criar**.
3. O Google mostra uma senha de 16 letras (por exemplo `abcd efgh ijkl mnop`). Copie: ela só aparece uma vez. Pode colar com ou sem os espaços.

Se um dia a senha vazar, apague-a nessa mesma página e gere outra.

## 4. Colocar na Vercel

1. Abra o projeto **doulos** na Vercel → **Settings** → **Environment Variables**.
2. Adicione, marcando **Production** (e **Preview**, se quiser testar lá):

   | Nome | Valor | Sensível? |
   | --- | --- | --- |
   | `GMAIL_USER` | `doulos735@gmail.com` | não |
   | `GMAIL_APP_PASSWORD` | a senha de app de 16 letras | **sim** (marque "Sensitive") |
   | `ALERT_EMAIL` (opcional) | para onde vão os avisos de erro; vazio = a própria conta | não |

3. Em **Deployments**, abra o último deploy → **⋯** → **Redeploy**. As variáveis só valem num deploy novo.

## 5. Conferir

- **No app:** entre como líder e abra **Conta**. A seção "E-mail do app" mostra se o envio está ligado.
- **Pelo esqueci minha senha:** saia, toque em "Esqueci minha senha" e peça o link para o seu e-mail de discípulo de teste. Ele chega em menos de um minuto (olhe também o spam).
- **No seu computador** (opcional): coloque as mesmas duas variáveis no `.env.local` e rode:

  ```bash
  npm run mail:test -- seu-email@exemplo.com
  ```

  O script responde "Enviado para ..." ou explica o que deu errado (por exemplo, "O Gmail recusou o login").

## Limites e cuidados

- O Gmail gratuito envia até cerca de 500 e-mails por dia. Um grupo de discipulado fica muito abaixo disso.
- Os e-mails saem como texto simples, sem HTML: nada que alguém escreveu no app vira código no e-mail.
- Nunca coloque a senha de app no código, no GitHub ou no chat. Ela vive só na Vercel e no seu `.env.local`, que o Git ignora.
