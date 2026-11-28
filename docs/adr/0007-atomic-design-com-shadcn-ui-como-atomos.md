# 0007. Atomic Design com shadcn/ui como átomos

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Os componentes estavam agrupados por perfil (auth, disciple, leader), o que escondia reaproveitamento (o mesmo item de pedido de oração aparece para discípulo e líder).

## Decisão

Pastas por nível em `src/components`: `atoms` (com `atoms/ui` para os primitivos do shadcn, configurado em `components.json` para o `shadcn add` continuar funcionando), `molecules`, `organisms`, `templates`. As páginas do Atomic Design são as rotas em `src/app`. Um componente só importa de níveis iguais ou abaixo.

## Alternativas consideradas

- Pastas por funcionalidade (feature folders): boas em apps grandes, mas o Atomic Design foi pedido e deixa o reaproveitamento explícito.

## Consequências

- Imports mudam de caminho; a regra de dependência entre níveis fica documentada em `.claude/rules/frontend.md`.
