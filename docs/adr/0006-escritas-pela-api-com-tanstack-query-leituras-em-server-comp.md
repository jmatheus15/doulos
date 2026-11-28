# 0006. Escritas pela API com TanStack Query; leituras em Server Components

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Com a API existindo, manter também as Server Actions daria dois caminhos para cada escrita.

## Decisão

- Leitura: Server Components chamam os services direto (sem ida e volta HTTP dentro do próprio servidor).
- Escrita: componentes cliente usam `useMutation` do TanStack Query com o cliente `src/lib/api/client.ts`; no sucesso chamam `router.refresh()` para o servidor renderizar de novo com os dados atualizados.
- As Server Actions e o `revalidatePath` saem.
- `useApiMutation` (`src/hooks`) concentra o padrão (DRY): `router.refresh()` no sucesso e ida ao login quando a API responde 401 (sessão expirada). Mutations não repetem sozinhas (`retry: 0`), para não duplicar um pedido.
- O cliente `api()` transforma `{ error: { code, message } }` em `ApiError` (que é um `Error`) e dá mensagem em português para falta de rede.
- Formulários enviam com `onSubmit` + `preventDefault`: com `action`, o React 19 limpa os campos e um erro obrigaria a digitar tudo de novo.

## Alternativas consideradas

- Ler também pela API com `useQuery`: exigiria spinners e estados de carregamento no cliente para dados que o servidor já entrega prontos. Rejeitado (KISS).

## Consequências

- Estado de envio e erro de cada formulário vem do `useMutation` (`isPending`, `error`).
- O PDF aceita React Query como estratégia de sincronização.
