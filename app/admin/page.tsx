import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";
import { addInquiryNote, updateInquiryStatus, updateServiceRequestStatus } from "@/app/admin/actions";
import { inquiryStatusSchema } from "@/lib/validation";

export const metadata = { title: "Admin inbox" };
const statuses = [["new", "Received"], ["under_review", "Under review"], ["in_progress", "In progress"], ["responded", "Responded"], ["closed", "Closed"]] as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const query = (params.q || "").trim().slice(0, 120);
  const status = inquiryStatusSchema.safeParse(params.status || "");
  let inquiryQuery = supabase.from("customer_inquiries").select("id, submitted_by, name, email, interest, subject, message, status, created_at, source, business_divisions(name)").order("created_at", { ascending: false }).limit(100);
  if (query) inquiryQuery = inquiryQuery.ilike("subject", `%${query}%`);
  if (status.success) inquiryQuery = inquiryQuery.eq("status", status.data);
  const [{ count: total }, { count: newCount }, { data: inquiries, error }, { data: serviceRequests, error: requestsError }] = await Promise.all([
    supabase.from("customer_inquiries").select("id", { count: "exact", head: true }),
    supabase.from("customer_inquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    inquiryQuery,
    supabase.from("service_requests").select("id, user_id, subject, details, status, created_at, business_divisions(name)")
      .order("created_at", { ascending: false }).limit(100),
  ]);
  const accountIds = [...new Set([
    ...(serviceRequests || []).map((request) => request.user_id),
    ...(inquiries || []).map((inquiry) => inquiry.submitted_by).filter((id): id is string => Boolean(id)),
  ])];
  const { data: accountProfiles } = accountIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", accountIds)
    : { data: [] };
  const accountNames = new Map((accountProfiles || []).map((profile) => [profile.id, profile.full_name]));
  const inquiryIds = (inquiries || []).map((item) => item.id);
  const { data: notes } = inquiryIds.length
    ? await supabase.from("inquiry_notes").select("id, inquiry_id, note, created_at").in("inquiry_id", inquiryIds).order("created_at")
    : { data: [] };
  const notesByInquiry = new Map<string, typeof notes>();
  notes?.forEach((note) => notesByInquiry.set(note.inquiry_id, [...(notesByInquiry.get(note.inquiry_id) || []), note]));
  return <PortalFrame admin>
    <section className="portal-card" aria-labelledby="admin-title">
      <p className="section-kicker">Nexora administration</p><h1 id="admin-title">Inquiry inbox.</h1>
      <p>Review submissions and update their status. Changes are recorded in the activity log.</p>
      <div className="portal-grid portal-stats"><article className="portal-panel"><p className="section-kicker">All inquiries</p><strong>{total ?? 0}</strong></article><article className="portal-panel"><p className="section-kicker">Awaiting review</p><strong>{newCount ?? 0}</strong></article></div>
    </section>
    <section className="portal-card portal-card-spaced" aria-labelledby="inbox-list-title"><h2 id="inbox-list-title">Latest submissions</h2>
      <form className="portal-toolbar" method="get"><label>Search subject<input name="q" type="search" defaultValue={query} maxLength={120} /></label><label>Status<select name="status" defaultValue={status.success ? status.data : ""}><option value="">All statuses</option>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button className="portal-button" type="submit">Filter</button></form>
      {error ? <p className="portal-notice portal-error-box">The inbox could not be loaded. Check the Supabase database setup.</p> : !inquiries?.length ? <p className="portal-notice">There are no inquiries yet.</p> :
        <div className="portal-inquiry-list">{inquiries.map((inquiry) => { const division = inquiry.business_divisions as { name?: string } | null; return <article className="portal-inquiry" key={inquiry.id}>
          <div className="portal-section-heading"><div><span className="portal-badge">{inquiry.status.replaceAll("_", " ")}</span><h3>{inquiry.subject}</h3></div><time dateTime={inquiry.created_at}>{new Date(inquiry.created_at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div>
          <p className="portal-inquiry-meta">{inquiry.name || (inquiry.submitted_by ? accountNames.get(inquiry.submitted_by) : null) || "Account customer"}{inquiry.email ? <> · <a href={`mailto:${inquiry.email}`}>{inquiry.email}</a></> : null} · {division?.name || inquiry.interest || "General inquiry"} · {inquiry.source.replaceAll("_", " ")}</p>
          <p className="portal-inquiry-message">{inquiry.message}</p>
          {notesByInquiry.get(inquiry.id)?.map((note) => <div className="portal-note" key={note.id}><strong>Internal note</strong><small>{new Date(note.created_at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</small><p>{note.note}</p></div>)}
          <form action={addInquiryNote} className="portal-status-form"><input type="hidden" name="inquiryId" value={inquiry.id} /><label htmlFor={`note-${inquiry.id}`}>Internal note</label><input id={`note-${inquiry.id}`} name="note" maxLength={5000} required /><button className="portal-button portal-button-secondary" type="submit">Add note</button></form>
          <form action={updateInquiryStatus} className="portal-status-form"><input type="hidden" name="inquiryId" value={inquiry.id} /><label htmlFor={`status-${inquiry.id}`}>Update status</label><select id={`status-${inquiry.id}`} name="status" defaultValue={inquiry.status}>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className="portal-button" type="submit">Save status</button></form>
        </article>; })}</div>}
    </section>
    <section className="portal-card portal-card-spaced" aria-labelledby="requests-title"><h2 id="requests-title">Service requests</h2>
      {requestsError ? <p className="portal-notice portal-error-box">Service requests could not be loaded.</p> : !serviceRequests?.length ? <p className="portal-notice">There are no service requests yet.</p> : <div className="portal-inquiry-list">{serviceRequests.map((request) => {
        const division = request.business_divisions as { name?: string } | null;
        return <article className="portal-inquiry" key={request.id}><div className="portal-section-heading"><div><span className="portal-badge">{request.status.replaceAll("_", " ")}</span><h3>{request.subject}</h3></div><time>{new Date(request.created_at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div><p>{accountNames.get(request.user_id) || "Customer"} · {division?.name || "Nexora"}</p><p className="portal-inquiry-message">{request.details}</p><form action={updateServiceRequestStatus} className="portal-status-form"><input type="hidden" name="requestId" value={request.id} /><label htmlFor={`request-status-${request.id}`}>Update status</label><select id={`request-status-${request.id}`} name="status" defaultValue={request.status}>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><button className="portal-button" type="submit">Save status</button></form></article>;
      })}</div>}
    </section>
  </PortalFrame>;
}
