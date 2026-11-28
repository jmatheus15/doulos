# 0015. Banco local em memória e dados de demonstração

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Desenvolver contra o Atlas de produção arrisca os dados reais do grupo.

## Decisão

- `npm run db:local` sobe um MongoDB em memória na porta 27999 (`.env.local` aponta para ele).
- `npm run seed` apaga e recria dados de demonstração e **recusa** qualquer `MONGODB_URI` que não seja `127.0.0.1`/`localhost`.

## Alternativas consideradas

- Docker com MongoDB: mais uma dependência para instalar. Rejeitado (KISS).

## Consequências

- Os dados locais somem ao parar o banco; o seed recria em segundos.
