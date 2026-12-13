import Link from "next/link";
import { PortalFrame } from "@/components/portal-frame";
import { ProfileForm } from "@/components/profile-form";
import { requireCustomer } from "@/lib/auth";
import { markNotificationRead } from "@/app/dashboard/actions";

export const metadata = { title: "Customer dashboard" };
const statusLabels: Record<string, string> = { new: "Received", under_review: "Under review", in_progress: "In progress", responded: "Responded", closed: "Closed" };

export default async function DashboardPage() {
  const { supabase, user } = await requireCustomer();
  const [{ data: profile }, { data: inquiries, error }, { data: requests }, { data: notifications }, { data: conversations }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("customer_inquiries").select("id, subject, status, created_at, business_divisions(name)")
      .eq("submitted_by", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("service_requests").select("id, subject, status, created_at, business_divisions(name)")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("notifications").select("id, title, body, read_at, created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
    supabase.from("chat_conversations").select("id, title, created_at")
      .eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
  ]);
  const conversationIds = (conversations || []).map((conversation) => conversation.id);
  const { data: chatMessages } = conversationIds.length
    ? await supabase.from("chat_messages").select("conversation_id").in("conversation_id", conversationIds)
    : { data: [] };
  const messageCounts = new Map<string, number>();
  chatMessages?.forEach(({ conversation_id }) => messageCounts.set(conversation_id, (messageCounts.get(conversation_id) || 0) + 1));
  const name = profile?.full_name?.trim().split(/\s+/)[0] || "there";
  return <PortalFrame>
    <section className="portal-card" aria-labelledby="dashboard-title">
      <p className="section-kicker">Customer portal</p><h1 id="dashboard-title">Good to see you, {name}.</h1>
      <p>Track your inquiries and send a new request to the Nexora team.</p>
      <div className="portal-action-row"><Link className="portal-button portal-button-link" href="/dashboard/new-inquiry">Start an inquiry</Link><Link className="portal-button portal-button-secondary" href="/dashboard/new-service-request">New service request</Link></div>
    </section>
    <section className="portal-grid portal-card-spaced portal-dashboard-grid">
      <article className="portal-card"><p className="section-kicker">Account settings</p><h2>Your profile</h2>
        <ProfileForm userId={user.id} fullName={profile?.full_name || ""} email={user.email || ""} />
      </article>
      <article className="portal-card"><p className="section-kicker">Support</p><h2>Service requests</h2>
        <p><Link className="portal-link" href="/dashboard/new-service-request">Send a service request</Link></p>
        {!requests?.length ? <p className="portal-notice">No service requests yet.</p> : <ul className="portal-list">{requests.map((request) => <li key={request.id}><strong>{request.subject}</strong><span>{statusLabels[request.status] || "Received"} · {new Date(request.created_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</span></li>)}</ul>}
      </article>
    </section>
    <section className="portal-grid portal-card-spaced portal-dashboard-grid">
      <article className="portal-card"><p className="section-kicker">Updates</p><h2>Notifications</h2>
        {!notifications?.length ? <p className="portal-notice">No notifications yet.</p> : <ul className="portal-list">{notifications.map((notification) => <li key={notification.id}>
          <strong>{notification.title}</strong><span>{notification.body}</span><small>{new Date(notification.created_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</small>
          {!notification.read_at && <form action={markNotificationRead}><input type="hidden" name="notificationId" value={notification.id} /><button className="portal-link portal-inline-button" type="submit">Mark as read</button></form>}
        </li>)}</ul>}
      </article>
      <article className="portal-card"><p className="section-kicker">Saved with your permission</p><h2>Chat history</h2>
        {!conversations?.length ? <p className="portal-notice">Saved conversations will appear here when you opt in using the chatbot.</p> : <ul className="portal-list">{conversations.map((conversation) => <li key={conversation.id}><strong><Link href={`/dashboard/conversations/${conversation.id}`}>{conversation.title}</Link></strong><span>{messageCounts.get(conversation.id) || 0} saved messages · {new Date(conversation.created_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</span></li>)}</ul>}
      </article>
    </section>
    <section className="portal-card portal-card-spaced" aria-labelledby="inquiries-title">
      <div className="portal-section-heading"><div><p className="section-kicker">Your account</p><h2 id="inquiries-title">Inquiry history</h2></div><span className="portal-badge">{inquiries?.length ?? 0} shown</span></div>
      {error ? <p className="portal-notice portal-error-box">Your inquiry history is temporarily unavailable. Please try again later.</p> : !inquiries?.length ?
        <div className="portal-notice"><p>You have not sent any inquiries through your account yet.</p><p><Link className="portal-link" href="/dashboard/new-inquiry">Send your first inquiry</Link></p></div> :
        <div className="portal-table-wrap"><table className="portal-table"><thead><tr><th>Subject</th><th>Division</th><th>Status</th><th>Submitted</th></tr></thead><tbody>
          {inquiries.map((inquiry) => { const division = inquiry.business_divisions as { name?: string } | null; return <tr key={inquiry.id}><td>{inquiry.subject}</td><td>{division?.name || "Nexora"}</td><td><span className="portal-badge">{statusLabels[inquiry.status] || "Received"}</span></td><td>{new Date(inquiry.created_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</td></tr>; })}
        </tbody></table></div>}
    </section>
    <p className="portal-footer">Signed in as {user.email || "your account"}. Only you and authorized Nexora administrators can view your inquiry history.</p>
  </PortalFrame>;
}
