import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <main className="portal-page">
      <div className="portal-shell">
        <nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/login">Sign in</Link></nav>
        <section className="portal-card" aria-labelledby="register-title">
          <p className="section-kicker">Customer portal</p><h1 id="register-title">Create your account.</h1>
          <p>New accounts receive customer access. Administrator access is granted separately by an authorized administrator.</p>
          <AuthForm mode="register" />
        </section>
        <p className="portal-footer"><Link href="/">Return to the public website</Link></p>
      </div>
    </main>
  );
}
