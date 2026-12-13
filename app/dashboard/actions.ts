"use server";
import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/lib/auth";

export async function markNotificationRead(formData: FormData) {
  const id = String(formData.get("notificationId") || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const { supabase, user } = await requireCustomer();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/dashboard");
}
