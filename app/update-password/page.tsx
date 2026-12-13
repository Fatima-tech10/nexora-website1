import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Choose a new password" };

export default function UpdatePasswordPage() {
  return (
    <main className="portal-page"><div className="portal-shell">
      <nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link></nav>
      <section className="portal-card" aria-labelledby="update-title">
        <p className="section-kicker">Account recovery</p><h1 id="update-title">Choose a new password.</h1>
        <p>Open this page from the password-reset email before saving a new password.</p>
        <AuthForm mode="update-password" />
        <p><Link className="portal-link" href="/login">Return to sign in</Link></p>
      </section>
    </div></main>
  );
}
