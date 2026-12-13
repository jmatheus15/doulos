"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { Button } from "@/components/atoms/ui/button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";

/** "Vou" e "Não vou" no próximo encontro (ADR 0052). Dá para mudar de ideia até o dia. */
export function RsvpButtons({ date, going }: { date: string; going: boolean | null }) {
  const [answer, setAnswer] = useState(going);
  const save = useApiMutation((value: boolean) => api("PUT", "/api/meeting/rsvp", { date, going: value }));
  const choose = (value: boolean) => {
    const before = answer;
    setAnswer(value);
    save.mutate(value, { onError: () => setAnswer(before) }); // falhou: volta ao que está salvo
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Você vai ao encontro?">
        <Button type="button" size="sm" variant={answer === true ? "default" : "outline"} aria-pressed={answer === true} disabled={save.isPending} onClick={() => choose(true)}>
          <Check aria-hidden /> Vou
        </Button>
        <Button type="button" size="sm" variant={answer === false ? "default" : "outline"} aria-pressed={answer === false} disabled={save.isPending} onClick={() => choose(false)}>
          <X aria-hidden /> Não vou
        </Button>
      </div>
      <FormMessage
        error={save.error}
        success={answer === true ? "Seu líder já sabe que você vai." : answer === false ? "Seu líder já sabe que você não vai. Vamos sentir sua falta!" : null}
      />
    </div>
  );
}
