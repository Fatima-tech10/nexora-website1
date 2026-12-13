import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Insights", description: "Updates and insights from Nexora Technologies." };
export default async function InsightsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: pages } = supabase ? await supabase.from("content_pages").select("slug, title, summary, published_at").eq("is_published", true).order("published_at", { ascending: false }) : { data: [] };
  return <main className="portal-page"><div className="portal-shell"><nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/">Home</Link></nav>
    <section className="portal-card"><p className="section-kicker">Ideas and updates</p><h1>Insights.</h1><p>Published notes and updates from Nexora Technologies.</p>
      {!pages?.length ? <p className="portal-notice">There are no published updates yet.</p> : <div className="portal-grid">{pages.map((page) => <article className="portal-panel" key={page.slug}><h2><Link href={`/insights/${page.slug}`}>{page.title}</Link></h2><p>{page.summary}</p>{page.published_at && <small>{new Date(page.published_at).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" })}</small>}</article>)}</div>}
    </section>
  </div></main>;
}
