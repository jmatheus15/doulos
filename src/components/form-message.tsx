import type { ActionState } from "@/types";

export function FormMessage({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm font-medium text-leaf" : "text-sm font-medium text-destructive"}>
      {state.message}
    </p>
  );
}
