# 0006. Escritas pela API com TanStack Query; leituras em Server Components

- **Status:** Aceito
- **Data:** 2026-11-28

## Contexto

Com a API existindo, manter também as Server Actions daria dois caminhos para cada escrita.

## Decisão

- Leitura: Server Components chamam os services direto (sem ida e volta HTTP dentro do próprio servidor).
- Escrita: componentes cliente usam `useMutation` do TanStack Query com o cliente `src/lib/api/client.ts`; no sucesso chamam `router.refresh()` para o servidor renderizar de novo com os dados atualizados.
- As Server Actions e o `revalidatePath` saem.

## Alternativas consideradas

- Ler também pela API com `useQuery`: exigiria spinners e estados de carregamento no cliente para dados que o servidor já entrega prontos. Rejeitado (KISS).

## Consequências

- Estado de envio e erro de cada formulário vem do `useMutation` (`isPending`, `error`).
- O PDF aceita React Query como estratégia de sincronização.
