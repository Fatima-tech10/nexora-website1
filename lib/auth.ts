import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireCustomer(nextPath = "/dashboard") {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?notice=setup-required");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return { supabase, user };
}

export async function requireAdmin(nextPath = "/admin") {
  const { supabase, user } = await requireCustomer(nextPath);
  const { data: role } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (!role) redirect("/dashboard?notice=admin-access-required");
  return { supabase, user };
}
