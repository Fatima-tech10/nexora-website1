import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalFrame } from "@/components/portal-frame";
import { requireCustomer } from "@/lib/auth";

type Props = { params: Promise<{ id: string }> };
export default async function SavedConversationPage({ params }: Props) {
  const { supabase, user } = await requireCustomer();
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: conversation } = await supabase.from("chat_conversations").select("id, title, created_at, consent_at")
    .eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!conversation) notFound();
  const { data: messages } = await supabase.from("chat_messages").select("id, role, content, created_at")
    .eq("conversation_id", id).order("sequence_no");
  return <PortalFrame><section className="portal-card"><p className="section-kicker">Saved with your permission</p><h1>{conversation.title}</h1>
    <p>This conversation is visible only to your account. It was saved after you selected the chat save option.</p>
    {!messages?.length ? <p className="portal-notice">No messages were saved.</p> : <div className="portal-inquiry-list">{messages.map((message) => <article className="portal-panel" key={message.id}><div className="portal-section-heading"><strong>{message.role === "assistant" ? "Nexora assistant" : "You"}</strong><time>{new Date(message.created_at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC</time></div><p className="portal-inquiry-message">{message.content}</p></article>)}</div>}
    <p><Link className="portal-link" href="/dashboard">Back to dashboard</Link></p>
  </section></PortalFrame>;
}
