# 0018. Minha conta, gestão do grupo e sessão conferida no banco

- **Status:** Aceito
- **Data:** 2026-12-08

## Contexto
O app guarda reflexões espirituais e pedidos pessoais de um grupo real. Faltavam: editar o próprio nome e senha, **apagar a conta com os dados** (LGPD), o líder tirar alguém do grupo e trocar um código de convite vazado, e um caminho para quem ficou sem grupo entrar em outro.

Além disso, a sessão é um JWT de até 30 dias (ADR 0003): uma conta apagada ou um nome alterado continuavam valendo no token até ele expirar.

## Decisão
**Rotas novas** (ADR 0005):

| Método e rota | Quem | O que faz |
| --- | --- | --- |
| `GET /api/me` | logado | Conta: nome, e-mail, papel, código (líder) ou nome do líder (discípulo) |
| `PATCH /api/me` | logado | Muda o nome (só o nome: papel, e-mail e código são ignorados) |
| `DELETE /api/me` | logado | Apaga a conta; exige `{ "password" }` |
| `PUT /api/me/password` | logado | Troca a senha; exige a atual e segue as regras de senha forte |
| `PUT /api/me/group` | discípulo | Entra ou troca de grupo com `{ "inviteCode" }` |
| `POST /api/leader/invite-code` | líder | Gera um código novo; o antigo para de funcionar |
| `DELETE /api/leader/disciples/:id` | líder | Tira o discípulo do grupo (404 se não for do grupo) |

**Regras:**
- Apagar a conta remove o usuário, os devocionais e os pedidos dele. Se for líder, os discípulos **ficam sem grupo, com os dados intactos**, e podem entrar em outro com um código.
- Remover do grupo não apaga nada do discípulo: só desfaz o vínculo (sai do painel e do mural).
- Ações destrutivas e de credencial pedem a senha de novo: sessão esquecida aberta não basta.
- **Sessão conferida no banco:** `getCurrentUser()` lê o id do JWT e busca o usuário (`findSessionUser`). Conta apagada → 401/login; nome e papel vêm do banco, não do token.
- O handler da API aceita corpo JSON também no `DELETE` (a senha), e requisição **sem** `Content-Type` segue sem corpo (ex.: gerar código); corpo de outro tipo continua 415 (ADR 0009).

**Telas:** página `/conta` (os dois papéis; protegida também no `proxy.ts`) com perfil, senha, grupo e "Apagar conta" com a senha e confirmação. O líder gera código novo pela conta ou pelo painel (o mesmo `InviteCodeManager`) e tira alguém do grupo na página do discípulo. O discípulo sem grupo vê um aviso na tela "Hoje" com o caminho para entrar em outro.

## Alternativas consideradas
- Apagar os discípulos junto com o líder: destruiria dados de outras pessoas. Rejeitado.
- "Desativar" conta em vez de apagar: a LGPD pede eliminação quando o titular solicita. Rejeitado.
- Revogar JWT com lista negra: exigiria armazenamento extra; uma busca por id no banco por requisição é barata e resolve conta apagada e dados desatualizados. Escolhido o mais simples.

## Consequências
- Uma consulta a mais por requisição autenticada (por `_id`, indexada).
- O `proxy.ts` continua olhando só o JWT (primeira camada); a verificação real fica no servidor.
- A troca de senha errada não conta para o bloqueio de força bruta do login (exige estar logado). Aceito.
