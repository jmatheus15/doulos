"use client";

import { useMutation } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";

/**
 * Escrita pela API com TanStack Query (ADR 0006). No sucesso, `router.refresh()` faz o servidor
 * renderizar a página de novo com os dados atualizados; sessão expirada (401) volta para o login.
 */
export function useApiMutation<TVars = void, TData = unknown>(
  mutationFn: (vars: TVars) => Promise<TData>,
  { onSuccess }: { onSuccess?: (data: TData, vars: TVars) => void } = {},
) {
  const router = useRouter();
  const path = usePathname();
  return useMutation<TData, ApiError, TVars>({
    mutationFn,
    onSuccess: (data, vars) => {
      onSuccess?.(data, vars);
      router.refresh();
    },
    onError: (error) => {
      if (error.status === 401) router.push(`/login?callbackUrl=${encodeURIComponent(path)}`);
    },
  });
}
