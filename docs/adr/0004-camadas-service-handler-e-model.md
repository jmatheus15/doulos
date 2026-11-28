# 0004. Camadas: service, handler e model

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

A mesma regra de negócio é usada pelas páginas (leitura) e pela API (escrita). Sem uma camada única ela se duplicaria.

## Decisão

- **Services** (`src/lib/services`) são a única fonte das regras: recebem o id do usuário autenticado e a entrada crua (`unknown`), validam com Zod (`src/lib/validation.ts`), acessam o Mongoose e devolvem DTOs.
- **Handlers** da API e **Server Components** são adaptadores finos sobre os services.
- Comandos lançam `AppError` (ADR 0008); consultas devolvem `null` quando não acham (separação comando/consulta).

## Alternativas consideradas

- Repositórios + casos de uso (Clean Architecture completa): camadas demais para o tamanho do domínio. Rejeitado (KISS).

## Consequências

- Testes de regra de negócio chamam os services direto, sem HTTP.
