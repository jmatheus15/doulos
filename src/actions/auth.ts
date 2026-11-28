"use server";

import { redirect } from "next/navigation";
import { registerUser } from "@/lib/services/users";
import type { ActionState } from "@/types";
import { toActionState } from "./result";

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const res = await toActionState(() => registerUser(Object.fromEntries(formData)), "");
  if (!res?.ok) return res;
  redirect("/login?cadastro=ok");
}
