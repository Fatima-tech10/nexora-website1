import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { setAdminRole } from "@/app/admin/customers/actions";

export const metadata = { title: "Manage customers" };
export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; notice?: string }> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const query = (params.q || "").trim().slice(0, 80).toLowerCase();
  const admin = createSupabaseAdminClient();
  const result = admin ? await admin.auth.admin.listUsers({ page: 1, perPage: 100 }) : null;
  const users = (result?.data.users || []).filter((user) => {
    const fullName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
    return !query || `${user.email || ""} ${fullName}`.toLowerCase().includes(query);
  });
  const ids = users.map((user) => user.id);
  const [{ data: profiles }, { data: roles }] = ids.length ? await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", ids),
    supabase.from("user_roles").select("user_id, role").in("user_id", ids),
  ]) : [{ data: [] }, { data: [] }];
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name]));
  const admins = new Set((roles || []).filter((role) => role.role === "admin").map((role) => role.user_id));
  return <PortalFrame admin><section className="portal-card">
    <p className="section-kicker">Administrator tools</p><h1>Customers and roles.</h1>
    <p>Account emails come from Supabase Auth. Only the first 100 accounts are loaded for this setup; role changes are audited and the last administrator cannot be removed.</p>
    {params.notice === "role-update-failed" && <p className="portal-notice portal-error-box">The role could not be changed. Check that another administrator remains.</p>}
    {!admin && <p className="portal-notice portal-error-box">Customer management requires the server-only Supabase service key.</p>}
    {result?.error && <p className="portal-notice portal-error-box">Customer accounts could not be loaded.</p>}
    <form className="portal-toolbar" method="get"><label>Find an account<input name="q" type="search" defaultValue={params.q || ""} maxLength={80} placeholder="Name or email" /></label><button className="portal-button" type="submit">Search</button></form>
    {!users.length ? <p className="portal-notice">No matching accounts found.</p> : users.map((user) => {
      const isAdmin = admins.has(user.id);
      const metadataName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
      return <article className="portal-admin-row" key={user.id}><div className="portal-section-heading"><div><h3>{names.get(user.id) || metadataName || "Nexora customer"}</h3><p>{user.email || "No email"} · {isAdmin ? "Administrator" : "Customer"}</p></div><time>{new Date(user.created_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</time></div>
        <form action={setAdminRole}><input type="hidden" name="userId" value={user.id} /><input type="hidden" name="enabled" value={String(!isAdmin)} /><button className="portal-button portal-button-secondary" type="submit">{isAdmin ? "Remove administrator" : "Grant administrator"}</button></form>
      </article>;
    })}
  </section></PortalFrame>;
}
