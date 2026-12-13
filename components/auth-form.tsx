"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AuthMode = "login" | "register" | "reset" | "update-password";

export function AuthForm({ mode, nextPath = "/dashboard" }: { mode: AuthMode; nextPath?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication is not connected yet. Add the Supabase project settings to the hosting environment.");
      setBusy(false);
      return;
    }

    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    const origin = window.location.origin;
    const callback = new URL("/auth/callback", origin);
    callback.searchParams.set("next", mode === "update-password" ? "/update-password" : nextPath);

    try {
      if (mode === "register") {
        const fullName = String(form.get("fullName") || "").trim();
        if (password.length < 12) throw new Error("Use a password with at least 12 characters.");
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callback.toString(), data: { full_name: fullName } },
        });
        if (authError) throw authError;
        if (data.session) router.push("/dashboard");
        else setMessage("Check your email for the verification link before signing in.");
      } else if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.push(nextPath);
      } else if (mode === "reset") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: callback.toString(),
        });
        if (authError) throw authError;
        setMessage("If the address belongs to an account, a password-reset link will arrive by email.");
      } else {
        if (password.length < 12) throw new Error("Use a password with at least 12 characters.");
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage("Your password has been updated. You can continue to your dashboard.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The request could not be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="portal-form" onSubmit={submit}>
      {mode === "register" && (
        <label>Full name<input name="fullName" autoComplete="name" maxLength={120} required /></label>
      )}
      {mode !== "update-password" && (
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      )}
      {mode !== "reset" && (
        <label>{mode === "update-password" ? "New password" : "Password"}
          <input name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={12} required />
        </label>
      )}
      <button className="portal-button" type="submit" disabled={busy}>
        {busy ? "Please wait…" : mode === "register" ? "Create account" : mode === "login" ? "Sign in" : mode === "reset" ? "Send reset link" : "Update password"}
      </button>
      <p className="portal-status" role="status" aria-live="polite">{message}</p>
      {error && <p className="portal-error" role="alert">{error}</p>}
    </form>
  );
}
