# 0002. MongoDB Atlas + Mongoose com conexão Singleton

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

O PDF exige MongoDB Atlas com Singleton. Na Vercel cada função serverless e cada hot reload do `next dev` reimportaria o módulo e abriria uma nova conexão, estourando o limite do Atlas.

## Decisão

`connectDB()` em `src/lib/db.ts` guarda a conexão (e a promessa em andamento) em `globalThis._mongoose`. Todo acesso ao banco passa por ele. Models usam `models.X ?? model(...)`. O Atlas foi provisionado pela integração da Vercel, que injeta `MONGODB_URI`.

## Alternativas consideradas

- Driver nativo sem ODM: menos validação de esquema e mais código repetido. Rejeitado.
- Prisma: suporte a MongoDB mais limitado e um passo de geração a mais. Rejeitado.

## Consequências

- Uma conexão por instância. Se a conexão falhar, a promessa é zerada para tentar de novo na próxima chamada.
