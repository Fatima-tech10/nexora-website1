import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Sign in" };

function safeNext(value?: string) {
  if (!value || value.includes("\\") || value.startsWith("//")) return "/dashboard";
  if (value === "/admin" || value === "/dashboard" || value === "/dashboard/new-inquiry" || value === "/dashboard/new-service-request") return value;
  return "/dashboard";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  return (
    <main className="portal-page">
      <div className="portal-shell">
        <nav className="portal-nav"><Link className="brand" href="/">NEXORA<span>.</span></Link><Link href="/register">Create an account</Link></nav>
        <section className="portal-card" aria-labelledby="login-title">
          <p className="section-kicker">Customer portal</p><h1 id="login-title">Welcome back.</h1>
          <p>Sign in to review your profile and track inquiries sent to Nexora.</p>
          <AuthForm mode="login" nextPath={nextPath} />
          <p><Link className="portal-link" href="/reset-password">Forgot your password?</Link></p>
        </section>
        <p className="portal-footer"><Link href="/">Return to the public website</Link></p>
      </div>
    </main>
  );
}
