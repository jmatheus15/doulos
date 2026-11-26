"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { createPrayer, deletePrayer, togglePrayer } from "@/lib/services/prayers";
import type { ActionState } from "@/types";

function refresh() {
  revalidatePath("/discipulo/oracao");
  revalidatePath("/lider", "layout");
}

export async function createPrayerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("disciple");
  const res = await createPrayer(user.id, Object.fromEntries(formData));
  if (res.ok) refresh();
  return res;
}

export async function togglePrayerAction(formData: FormData) {
  const user = await requireUser("disciple");
  if (await togglePrayer(user.id, formData.get("id"))) refresh();
}

export async function deletePrayerAction(formData: FormData) {
  const user = await requireUser("disciple");
  if (await deletePrayer(user.id, formData.get("id"))) refresh();
}
