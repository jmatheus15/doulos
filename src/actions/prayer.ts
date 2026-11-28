"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { createPrayer, deletePrayer, setPrayerAnswered } from "@/lib/services/prayers";
import type { ActionState } from "@/types";
import { isOn, toActionState } from "./result";

function refresh() {
  revalidatePath("/discipulo/oracao");
  revalidatePath("/lider", "layout");
}

export async function createPrayerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("disciple");
  const input = { text: formData.get("text"), visibility: formData.get("visibility") ?? undefined };
  const message = input.visibility === "group" ? "Pedido compartilhado com o grupo" : "Pedido enviado só para o líder";
  const res = await toActionState(() => createPrayer(user.id, input), message);
  if (res?.ok) refresh();
  return res;
}

export async function togglePrayerAction(formData: FormData) {
  const user = await requireUser("disciple");
  const res = await toActionState(() => setPrayerAnswered(user.id, formData.get("id"), { answered: isOn(formData.get("answered")) }), "");
  if (res?.ok) refresh();
}

export async function deletePrayerAction(formData: FormData) {
  const user = await requireUser("disciple");
  const res = await toActionState(() => deletePrayer(user.id, formData.get("id")), "");
  if (res?.ok) refresh();
}
