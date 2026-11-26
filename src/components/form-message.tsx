import type { ActionState } from "@/types";

export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"}>
      {state.message}
    </p>
  );
}
