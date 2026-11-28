import { AppError } from "@/lib/errors";
import type { ActionState } from "@/types";

/**
 * Ponte temporária entre os services (que lançam AppError) e as Server Actions das telas.
 * shortcut: some quando o ramo frontend trocar as Server Actions pela API (ADR 0006).
 */
export async function toActionState(run: () => Promise<unknown>, message: string): Promise<ActionState> {
  try {
    await run();
    return { ok: true, message };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, message: e.message };
    throw e;
  }
}

export const isOn = (v: FormDataEntryValue | null) => v === "on" || v === "true";
