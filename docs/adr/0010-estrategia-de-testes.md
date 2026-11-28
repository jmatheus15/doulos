# 0010. Estratégia de testes

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Pedido do usuário: toda funcionalidade nova ganha teste, e os principais ataques são testados.

## Decisão

- Vitest com um MongoDB em memória por execução (`mongodb-memory-server`, `tests/global-setup.ts`) e um banco por arquivo de teste.
- Regra de negócio testada nos services; rotas da API testadas chamando o `GET`/`POST`… exportado com um `Request` e a sessão simulada.
- Coleção do Postman executada pelo Newman como teste de ponta a ponta da API (ADR 0014).

## Alternativas consideradas

- Playwright no CI para as telas: custo alto para o tamanho do projeto; as telas são verificadas manualmente no navegador antes de cada merge.

## Consequências

- Os testes não dependem do Atlas nem de rede.
