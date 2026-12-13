import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = { title: "Services", description: "Published Nexora service information." };
export default async function ServicesPage() {
  const supabase = await createSupabaseServerClient();
  const { data: services } = supabase ? await supabase.from("services").select("slug, title, summary, business_divisions(name)").eq("is_published", true).order("title") : { data: [] };
  return <main className="portal-page"><div className="portal-shell"><nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/">Home</Link></nav>
    <section className="portal-card"><p className="section-kicker">What Nexora offers</p><h1>Services.</h1><p>Only services confirmed by Nexora are listed here. Planned capabilities are not presented as operational services.</p>
      {!services?.length ? <p className="portal-notice">No services are currently listed. Contact Nexora to discuss your requirements.</p> : <div className="portal-grid">{services.map((service) => { const division = service.business_divisions as { name?: string } | null; return <article className="portal-panel" key={service.slug}><p className="section-kicker">{division?.name || "Nexora"}</p><h2><Link href={`/services/${service.slug}`}>{service.title}</Link></h2><p>{service.summary}</p></article>; })}</div>}
    </section></div></main>;
}
