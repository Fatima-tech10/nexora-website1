import Link from "next/link";
import type { ReactNode } from "react";
import { SignOutButton } from "@/components/sign-out-button";

export function PortalFrame({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  return <main className="portal-page"><div className="portal-shell">
    <nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><div className="portal-nav-actions">
      <Link href={admin ? "/admin" : "/dashboard"}>{admin ? "Admin inbox" : "My dashboard"}</Link>
      {admin && <><Link href="/admin/customers">Customers</Link><Link href="/admin/services">Services</Link><Link href="/admin/content">Content</Link><Link href="/admin/knowledge">AI knowledge</Link><Link href="/admin/activity">Activity</Link><Link href="/dashboard">Customer view</Link></>}<SignOutButton />
    </div></nav>
    {children}
    <p className="portal-footer"><Link href="/">Return to the public website</Link></p>
  </div></main>;
}
