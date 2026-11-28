# 0008. Herança só na hierarquia de erros; composição no React

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Foi pedido seguir herança. Em React, herança de componentes é desaconselhada pela própria equipe do React; composição resolve com menos acoplamento.

## Decisão

- Backend: `AppError` (código + status HTTP) com filhos `ValidationError` (422), `UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404) e `ConflictError` (409). O `handler()` trata qualquer `AppError` de forma uniforme e o resto vira 500 genérico (sem vazar detalhes).
- Frontend: composição (props, `children`, variantes do `cva`); nenhum componente estende outro.

## Alternativas consideradas

- Classes base para services ou repositórios: não há comportamento comum suficiente para justificar. Rejeitado (KISS).

## Consequências

- Um erro novo é uma classe de poucas linhas; o mapeamento para HTTP fica num lugar só (DRY).
