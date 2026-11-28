---
paths:
  - "src/components/**"
  - "src/app/**/*.tsx"
  - "src/store/**"
  - "src/app/globals.css"
---

# Regras do frontend

## Atomic Design
| Nível | Pasta | O que é | Pode usar |
| --- | --- | --- | --- |
| Átomo | `components/atoms` (+ `atoms/ui` do shadcn) | Peça indivisível: botão, campo, logo, mensagem | Só outros átomos de `ui` |
| Molécula | `components/molecules` | Poucos átomos com um propósito: item de oração, link de navegação | Átomos |
| Organismo | `components/organisms` | Bloco com comportamento ou dados: formulários, listas, cabeçalho | Outros organismos, moléculas e átomos |
| Template | `components/templates` | Esqueleto de página sem dados reais | Organismos, moléculas, átomos |
| Página | `app/**/page.tsx` | Busca os dados e preenche o template | Tudo |

Um componente nunca importa de um nível acima do seu (verificado em `tests/architecture.test.ts`). Molécula que precisa de uma ação recebe a ação pronta por prop/slot (ex.: `PrayerItem` recebe `actions`), em vez de importar um organismo.

## Dados
- **Leitura:** Server Component chama o service direto. Sem `useEffect` para buscar dados.
- **Escrita:** componente cliente usa `useApiMutation` (`src/hooks/use-api-mutation.ts`, sobre o `useMutation` do TanStack Query) com o cliente `api()` de `src/lib/api/client.ts`. Ele chama `router.refresh()` no sucesso e manda para o login em 401. Envio com `onSubmit` + `preventDefault`.
- **Estado de interface** (filtros, abertos/fechados) no Zustand (`src/store`) quando é compartilhado; `useState` quando é local.
- `"use client"` só nas folhas interativas.

## Visual (ADR 0013)
- Tokens em `globals.css`: índigo `primary`, `flame` (âmbar, só constância), `leaf` (verde, "feito"). Não invente cores fora dos tokens.
- Bricolage Grotesque na interface; Literata (`font-serif`) só para versículos e reflexões.
- Evite: rótulos em caixa alta, separadores " · ", cartões iguais para tudo, sombras decorativas.
- Componentes do Next: `<Link>`, `<Image>`. Acessibilidade: foco visível, `aria-*` em controles customizados, contraste AA, `prefers-reduced-motion`.
- Formulários: campos que o usuário digitou ficam controlados ou o envio usa `onSubmit` (o React 19 limpa formulários com `action`).
- Mobile primeiro: o grupo usa o app no celular.
