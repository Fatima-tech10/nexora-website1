"use client";

import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { profileSchema } from "@/lib/validation";

export function ProfileForm({ userId, fullName, email }: { userId: string; fullName: string; email: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = profileSchema.safeParse({ fullName: new FormData(form).get("fullName") });
    setMessage(""); setError("");
    if (!parsed.success) { setError("Enter a name between 2 and 120 characters."); return; }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setError("Account settings are not connected yet."); return; }
    setBusy(true);
    try {
      const { error: profileError } = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", userId);
      if (profileError) setError("Your profile could not be updated. Please try again.");
      else setMessage("Your profile has been updated.");
    } catch {
      setError("Your profile could not be updated. Check your connection and try again.");
    } finally { setBusy(false); }
  }
  return <form className="portal-form" onSubmit={submit}>
    <label>Full name<input name="fullName" defaultValue={fullName} maxLength={120} autoComplete="name" required /></label>
    <label>Email address<input type="email" value={email} readOnly /></label>
    <button className="portal-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    <p className="portal-status" role="status" aria-live="polite">{message}</p>{error && <p className="portal-error" role="alert">{error}</p>}
  </form>;
}
