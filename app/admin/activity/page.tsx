import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Activity log" };
export default async function AdminActivityPage() {
  const { supabase } = await requireAdmin();
  const { data: rows, error } = await supabase.from("activity_logs").select("id, actor_id, action, entity_type, entity_id, details, created_at").order("created_at", { ascending: false }).limit(100);
  return <PortalFrame admin><section className="portal-card"><p className="section-kicker">Administrator tools</p><h1>Activity log.</h1><p>Recent inquiry, content, chatbot knowledge, and administrator role changes.</p>
    {error ? <p className="portal-notice portal-error-box">The activity log could not be loaded.</p> : !rows?.length ? <p className="portal-notice">No activity has been recorded yet.</p> : <div className="portal-inquiry-list">{rows.map((row) => <article className="portal-inquiry" key={row.id}><div className="portal-section-heading"><strong>{row.action.replaceAll("_", " ")}</strong><time>{new Date(row.created_at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div><p>{row.entity_type}{row.entity_id ? ` · ${row.entity_id}` : ""}</p><small>Actor: {row.actor_id || "system"}</small><pre className="portal-json">{JSON.stringify(row.details, null, 2)}</pre></article>)}</div>}
  </section></PortalFrame>;
}
