"use server";

import { redirect } from "next/navigation";
import { safeNext, signInAdmin } from "@/domains/staff/staff.service";

export async function signInAction(_prev: { error: string } | null, form: FormData) {
  const result = await signInAdmin(
    String(form.get("email") ?? ""),
    String(form.get("password") ?? ""),
  );
  if (!result.ok) return { error: result.error };
  redirect(safeNext(String(form.get("siguiente") ?? "")));
}
