"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { useToast } from "@/store/toast";

/**
 * Apagar com "Desfazer" no lugar da janela de confirmação (ADR 0038): o item some na hora e o DELETE
 * só vai quando o aviso some. Se o servidor recusar, o item volta e o aviso explica.
 * `removing` marca o item com data-removing; o <li> se esconde com has-data-removing:hidden.
 */
export function useUndoableDelete(path: string, message: string) {
  const [removing, setRemoving] = useState(false);
  const router = useRouter();
  const show = useToast((s) => s.show);

  const remove = () => {
    setRemoving(true);
    show({
      message,
      undo: () => setRemoving(false),
      commit: () =>
        api("DELETE", path).then(
          () => router.refresh(),
          (error: Error) => {
            setRemoving(false);
            show({ message: error.message });
          },
        ),
    });
  };
  return { removing, remove };
}
