import Link from "next/link";
import { PortalFrame } from "@/components/portal-frame";
import { ServiceRequestForm } from "@/components/service-request-form";
import { requireCustomer } from "@/lib/auth";

export const metadata = { title: "New service request" };
export default async function NewServiceRequestPage() {
  const { user } = await requireCustomer("/dashboard/new-service-request");
  return <PortalFrame><section className="portal-card" aria-labelledby="service-request-title">
    <p className="section-kicker">Customer portal</p><h1 id="service-request-title">Make a service request.</h1>
    <p>Nexora is an early-stage venture. This form helps organize a conversation; it does not confirm that a service is currently available.</p>
    <ServiceRequestForm userId={user.id} /><p><Link className="portal-link" href="/dashboard">Back to dashboard</Link></p>
  </section></PortalFrame>;
}
