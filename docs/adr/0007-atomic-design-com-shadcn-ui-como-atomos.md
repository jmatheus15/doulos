# 0007. Atomic Design com shadcn/ui como átomos

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Os componentes estavam agrupados por perfil (auth, disciple, leader), o que escondia reaproveitamento (o mesmo item de pedido de oração aparece para discípulo e líder).

## Decisão

Inventário atual:

| Nível | Componentes |
| --- | --- |
| Átomos | `ui/*` (shadcn), `Logo`, `SubmitButton`, `FormMessage`, `EmptyState`, `LogoutButton` |
| Moléculas | `NavLinks`, `SectionHeader`/`Section`, `Field`, `DevotionalItem`/`Timeline`, `PrayerItem`, `InviteCode` |
| Organismos | `AppHeader`, `LoginForm`, `RegisterForm`, `DevotionalForm`, `StreakCard`, `Diary`, `LeaderReply`, `PrayerForm`, `PrayerList`, `PrayerActions`, `DiscipleList`, `ProfileForm`, `PasswordForm`, `JoinGroupForm`, `DeleteAccountForm`, `InviteCodeManager`, `RemoveDiscipleButton` |
| Templates | `AppShell`, `AuthShell` |

Pastas por nível em `src/components`: `atoms` (com `atoms/ui` para os primitivos do shadcn, configurado em `components.json` para o `shadcn add` continuar funcionando), `molecules`, `organisms`, `templates`. As páginas do Atomic Design são as rotas em `src/app`. Um componente só importa de níveis iguais ou abaixo; `tests/architecture.test.ts` falha se alguém quebrar a regra. Quando uma molécula precisa de comportamento (ex.: o item de oração com botões), ela recebe o organismo pronto por slot (`actions`), em vez de importá-lo (composição, ADR 0008).

## Alternativas consideradas

- Pastas por funcionalidade (feature folders): boas em apps grandes, mas o Atomic Design foi pedido e deixa o reaproveitamento explícito.

## Consequências

- Imports mudam de caminho; a regra de dependência entre níveis fica documentada em `.claude/rules/frontend.md`.
