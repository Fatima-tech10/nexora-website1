import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";
import { createContentPage, saveContentBlock, setContentPublished } from "@/app/admin/content/actions";

export const metadata = { title: "Manage website content" };
export default async function AdminContentPage() {
  const { supabase } = await requireAdmin();
  const { data: pages, error } = await supabase.from("content_pages")
    .select("id, slug, title, summary, is_published, updated_at, content_blocks(id, block_key, heading, body, sort_order)")
    .order("updated_at", { ascending: false });
  return <PortalFrame admin><section className="portal-card">
    <p className="section-kicker">Administrator tools</p><h1>Website content.</h1>
    <p>Create an insight page, add ordered text blocks, and publish it when the content is approved.</p>
    <form action={createContentPage} className="portal-admin-form"><h2>New page</h2>
      <label>Title<input name="title" maxLength={160} required /></label><label>Page address<input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} placeholder="insight-title" required /></label>
      <label>Short summary<input name="summary" maxLength={500} /></label><button className="portal-button" type="submit">Create draft</button>
    </form>
  </section>
  <section className="portal-card portal-card-spaced"><h2>Pages</h2>
    {error ? <p className="portal-notice portal-error-box">Content pages could not be loaded.</p> : !pages?.length ? <p className="portal-notice">No content pages have been created yet.</p> : pages.map((page) => (
      <article className="portal-admin-row" key={page.id}><div className="portal-section-heading"><div><h3>{page.title}</h3><p><code>/insights/{page.slug}</code> · {page.is_published ? "Published" : "Draft"}</p></div>
        <form action={setContentPublished}><input type="hidden" name="pageId" value={page.id} /><input type="hidden" name="published" value={String(!page.is_published)} /><button className="portal-button" type="submit">{page.is_published ? "Unpublish" : "Publish"}</button></form></div>
      <p>{page.summary}</p>
      {page.content_blocks?.map((block) => <div className="portal-note" key={block.id}><strong>{block.sort_order}. {block.heading || block.block_key}</strong><p>{block.body}</p></div>)}
      <form action={saveContentBlock} className="portal-admin-form"><h3>Add or update a text block</h3><input type="hidden" name="pageId" value={page.id} />
        <label>Block key<input name="blockKey" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} required /></label><label>Heading<input name="heading" maxLength={160} /></label>
        <label>Text<textarea name="body" maxLength={12000} /></label><label>Order<input name="sortOrder" type="number" min={0} max={500} defaultValue={0} /></label><button className="portal-button" type="submit">Save block</button>
      </form>
    </article>))}
  </section></PortalFrame>;
}
