import Link from "next/link";
import { InquiryForm } from "@/components/inquiry-form";
import { PortalFrame } from "@/components/portal-frame";
import { requireCustomer } from "@/lib/auth";

export const metadata = { title: "Send an inquiry" };
export default async function NewInquiryPage() {
  const { user } = await requireCustomer("/dashboard/new-inquiry");
  return <PortalFrame><section className="portal-card" aria-labelledby="new-inquiry-title">
    <p className="section-kicker">Customer portal</p><h1 id="new-inquiry-title">Tell us what you’re exploring.</h1>
    <p>Your inquiry is linked to your account so you can follow its status from your dashboard.</p>
    <InquiryForm userId={user.id} /><p><Link className="portal-link" href="/dashboard">Back to dashboard</Link></p>
  </section></PortalFrame>;
}
