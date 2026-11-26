"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { saveTodayDevotional } from "@/lib/services/devotionals";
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
