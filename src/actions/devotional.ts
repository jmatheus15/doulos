"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { replyToDevotional, saveTodayDevotional, toggleAmen } from "@/lib/services/devotionals";
import type { ActionState } from "@/types";

export async function saveDevotionalAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("disciple");
  const res = await saveTodayDevotional(user.id, Object.fromEntries(formData));
  if (res.ok) {
    revalidatePath("/discipulo");
    revalidatePath("/lider", "layout");
  }
  return res;
}

export async function replyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("leader");
  const res = await replyToDevotional(user.id, formData.get("id"), { reply: formData.get("reply") });
  if (res.ok) {
    revalidatePath("/lider", "layout");
    revalidatePath("/discipulo");
  }
  return res;
}

export async function amenAction(formData: FormData) {
  const user = await requireUser("leader");
  if (await toggleAmen(user.id, formData.get("id"))) {
    revalidatePath("/lider", "layout");
    revalidatePath("/discipulo");
  }
}
