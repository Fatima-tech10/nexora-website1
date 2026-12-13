import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  return (
    <main className="portal-page"><div className="portal-shell">
      <nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/login">Sign in</Link></nav>
      <section className="portal-card" aria-labelledby="reset-title">
        <p className="section-kicker">Account recovery</p><h1 id="reset-title">Reset your password.</h1>
        <p>Enter the email address used for your account. If it exists, Supabase will send a secure reset link.</p>
        <AuthForm mode="reset" />
      </section>
    </div></main>
  );
}
