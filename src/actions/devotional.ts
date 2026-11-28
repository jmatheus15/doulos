"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { replyToDevotional, saveTodayDevotional, setAmen } from "@/lib/services/devotionals";
import type { ActionState } from "@/types";
import { isOn, toActionState } from "./result";

function refresh() {
  revalidatePath("/discipulo");
  revalidatePath("/lider", "layout");
}

export async function saveDevotionalAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("disciple");
  const input = { done: isOn(formData.get("done")), passage: formData.get("passage") ?? "", reflection: formData.get("reflection"), private: isOn(formData.get("private")) };
  const res = await toActionState(() => saveTodayDevotional(user.id, input), "Devocional registrado. Glória a Deus!");
  if (res?.ok) refresh();
  return res;
}

export async function replyAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("leader");
  const res = await toActionState(() => replyToDevotional(user.id, formData.get("id"), { reply: formData.get("reply") }), "Resposta enviada");
  if (res?.ok) refresh();
  return res;
}

export async function amenAction(formData: FormData) {
  const user = await requireUser("leader");
  const res = await toActionState(() => setAmen(user.id, formData.get("id"), { amen: isOn(formData.get("amen")) }), "");
  if (res?.ok) refresh();
}
