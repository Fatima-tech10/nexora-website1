import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };
async function getPage(slug: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("content_pages").select("id, slug, title, summary, content_blocks(heading, body, sort_order)").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? { title: page.title, description: page.summary } : { title: "Insight not found" };
}
export default async function InsightArticle({ params }: Props) {
  const page = await getPage((await params).slug);
  if (!page) notFound();
  const blocks = [...(page.content_blocks || [])].sort((a, b) => a.sort_order - b.sort_order);
  return <main className="portal-page"><article className="portal-shell portal-card"><nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/insights">All insights</Link></nav>
    <p className="section-kicker">Nexora insight</p><h1>{page.title}</h1><p>{page.summary}</p>
    <div className="insight-content">{blocks.map((block, index) => <section key={`${block.sort_order}-${index}`}><h2>{block.heading}</h2><p>{block.body}</p></section>)}</div>
    <p><Link className="portal-link" href="/">Return to Nexora</Link></p>
  </article></main>;
}
