"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";

export async function setAdminRole(formData: FormData) {
  const parsed = z.object({ userId: z.string().uuid(), enabled: z.enum(["true", "false"]) }).safeParse({
    userId: formData.get("userId"), enabled: formData.get("enabled"),
  });
  if (!parsed.success) return;
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("set_user_admin_role", { p_user_id: parsed.data.userId, p_enabled: parsed.data.enabled === "true" });
  if (error) redirect("/admin/customers?notice=role-update-failed");
  revalidatePath("/admin/customers");
  revalidatePath("/admin");
}
