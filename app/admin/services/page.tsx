import Link from "next/link";
import { PortalFrame } from "@/components/portal-frame";
import { requireAdmin } from "@/lib/auth";
import { createService, updateService } from "@/app/admin/services/actions";

export const metadata = { title: "Manage services" };
export default async function AdminServicesPage() {
  const { supabase } = await requireAdmin();
  const [{ data: services, error }, { data: divisions }] = await Promise.all([
    supabase.from("services").select("id, division_id, slug, title, summary, body, is_published, business_divisions(name)").order("created_at", { ascending: false }),
    supabase.from("business_divisions").select("id, name").order("name"),
  ]);
  return <PortalFrame admin><section className="portal-card">
    <p className="section-kicker">Administrator tools</p><h1>Services and capabilities.</h1>
    <p>Only publish descriptions that Nexora has confirmed. Published service pages are visible at <code>/services/[slug]</code>.</p>
    <form action={createService} className="portal-admin-form"><h2>Add a service</h2>
      <label>Service name<input name="title" minLength={2} maxLength={120} required /></label>
      <label>Page address<input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} placeholder="example-service" required /></label>
      <label>Division<select name="divisionId" defaultValue="">{divisions?.map((division) => <option key={division.id} value={division.id}>{division.name}</option>)}</select></label>
      <label>Short summary<input name="summary" maxLength={500} /></label><label>Details<textarea name="body" maxLength={10000} /></label>
      <label className="portal-checkbox"><input type="checkbox" name="isPublished" /> Publish this service</label>
      <button className="portal-button" type="submit">Add service</button>
    </form>
  </section>
  <section className="portal-card portal-card-spaced"><h2>Existing services</h2>
    {error ? <p className="portal-notice portal-error-box">Services could not be loaded.</p> : !services?.length ? <p className="portal-notice">No services have been added yet.</p> : services.map((service) => {
      const division = service.business_divisions as { name?: string } | null;
      return <form action={updateService} className="portal-admin-form portal-admin-row" key={service.id}>
        <input type="hidden" name="serviceId" value={service.id} /><h3>{service.title} <span className="portal-badge">{service.is_published ? "Published" : "Draft"}</span></h3>
        <p>{division?.name || "No division"} · <Link className="portal-link" href={`/services/${service.slug}`}>Preview page</Link></p>
        <label>Service name<input name="title" defaultValue={service.title} minLength={2} maxLength={120} required /></label>
        <label>Page address<input name="slug" defaultValue={service.slug} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} required /></label>
        <label>Division<select name="divisionId" defaultValue={service.division_id || ""}><option value="">No division</option>{divisions?.map((division) => <option key={division.id} value={division.id}>{division.name}</option>)}</select></label>
        <label>Short summary<input name="summary" defaultValue={service.summary} maxLength={500} /></label><label>Details<textarea name="body" defaultValue={service.body} maxLength={10000} /></label>
        <label className="portal-checkbox"><input type="checkbox" name="isPublished" defaultChecked={service.is_published} /> Published</label>
        <button className="portal-button" type="submit">Save service</button>
      </form>;
    })}
  </section></PortalFrame>;
}
