import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";
import { createKnowledgeDocument, updateKnowledgeDocument } from "@/app/admin/knowledge/actions";

export const metadata = { title: "Manage chatbot knowledge" };
export default async function AdminKnowledgePage() {
  const { supabase } = await requireAdmin();
  const { data: documents, error } = await supabase.from("knowledge_documents").select("id, slug, title, content, is_published, updated_at").order("title");
  return <PortalFrame admin><section className="portal-card">
    <p className="section-kicker">Administrator tools</p><h1>Approved AI knowledge.</h1>
    <p>Published source notes are retrieved for chatbot answers. Keep them factual and current; the chatbot is instructed not to invent Nexora claims.</p>
    <form action={createKnowledgeDocument} className="portal-admin-form"><h2>Add a source</h2>
      <label>Title<input name="title" maxLength={160} required /></label><label>Source key<input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} required /></label>
      <label>Approved source text<textarea name="content" minLength={10} maxLength={12000} required /></label><label className="portal-checkbox"><input type="checkbox" name="published" /> Make available to chatbot</label>
      <button className="portal-button" type="submit">Add source</button>
    </form>
  </section>
  <section className="portal-card portal-card-spaced"><h2>Source library</h2>
    {error ? <p className="portal-notice portal-error-box">Knowledge sources could not be loaded.</p> : !documents?.length ? <p className="portal-notice">No approved sources found.</p> : documents.map((document) => <form action={updateKnowledgeDocument} className="portal-admin-form portal-admin-row" key={document.id}>
      <input type="hidden" name="documentId" value={document.id} /><h3>{document.title} <span className="portal-badge">{document.is_published ? "In use" : "Draft"}</span></h3>
      <label>Title<input name="title" defaultValue={document.title} maxLength={160} required /></label><label>Source key<input name="slug" defaultValue={document.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} required /></label>
      <label>Approved source text<textarea name="content" defaultValue={document.content} minLength={10} maxLength={12000} required /></label><label className="portal-checkbox"><input type="checkbox" name="published" defaultChecked={document.is_published} /> Available to chatbot</label>
      <button className="portal-button" type="submit">Save source</button>
    </form>)}
  </section></PortalFrame>;
}
