"use client";

import { useState } from "react";
import { HandHeart } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { Button } from "@/components/atoms/ui/button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { PrayerDTO } from "@/types";

/** "Estou orando por você" (ADR 0026). Responde na hora e volta atrás se a API recusar. */
export function PrayingButton({ prayer }: { prayer: Pick<PrayerDTO, "id" | "prayingByMe"> }) {
  const [on, setOn] = useState(prayer.prayingByMe);
  const toggle = useApiMutation((praying: boolean) => api("PUT", `/api/prayers/${prayer.id}/praying`, { praying }));

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        size="sm"
        variant={on ? "default" : "outline"}
        aria-pressed={on}
        disabled={toggle.isPending}
        className="justify-self-start"
        onClick={() => {
          setOn(!on);
          toggle.mutate(!on, { onError: () => setOn(on) });
        }}
      >
        <HandHeart aria-hidden /> {on ? "Orando" : "Estou orando"}
      </Button>
      <FormMessage error={toggle.error} />
    </div>
  );
}
