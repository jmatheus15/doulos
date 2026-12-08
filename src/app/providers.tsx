"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import "@/lib/install-prompt"; // guarda o aviso de instalação do navegador desde o primeiro carregamento

export function Providers({ children }: { children: React.ReactNode }) {
  // Um QueryClient por navegador; escrita não repete sozinha (salvar duas vezes duplicaria um pedido)
  const [client] = useState(() => new QueryClient({ defaultOptions: { mutations: { retry: 0 } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
