import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ slug: string }> };
async function getService(slug: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("services").select("slug, title, summary, body, business_divisions(name)").eq("slug", slug).eq("is_published", true).maybeSingle();
  return data;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await getService((await params).slug);
  return service ? { title: service.title, description: service.summary } : { title: "Service not found" };
}
export default async function ServiceDetailPage({ params }: Props) {
  const service = await getService((await params).slug);
  if (!service) notFound();
  const division = service.business_divisions as { name?: string } | null;
  return <main className="portal-page"><article className="portal-shell portal-card"><nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/services">All services</Link></nav>
    <p className="section-kicker">{division?.name || "Nexora Technologies"}</p><h1>{service.title}</h1><p>{service.summary}</p><div className="insight-content"><p>{service.body}</p></div>
    <p className="portal-notice">Availability may change. Contact Nexora to discuss this service.</p><p><a className="portal-link" href="mailto:monijasikandar688@gmail.com">Contact Nexora</a></p>
  </article></main>;
}
