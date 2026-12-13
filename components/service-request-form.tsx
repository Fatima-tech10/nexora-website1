"use client";

import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { serviceRequestSchema } from "@/lib/validation";

export function ServiceRequestForm({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = serviceRequestSchema.safeParse({ division: values.get("division"), subject: values.get("subject"), details: values.get("details") });
    setError(""); setMessage("");
    if (!parsed.success) { setError("Check the division, subject, and details. Details need at least 10 characters."); return; }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) { setError("Service requests are not connected yet. Please use the email contact option."); return; }
    setBusy(true);
    try {
      const { data: divisions } = await supabase.from("business_divisions").select("id").eq("slug", parsed.data.division).limit(1);
      const { error: insertError } = await supabase.from("service_requests").insert({
        user_id: userId, division_id: divisions?.[0]?.id ?? null, subject: parsed.data.subject,
        details: parsed.data.details, status: "new",
      });
      if (insertError) setError("The service request could not be saved. Please try again or email Nexora.");
      else { form.reset(); setMessage("Your service request was received. You can track it from your dashboard."); }
    } catch {
      setError("The service request could not be saved. Check your connection and try again.");
    } finally { setBusy(false); }
  }
  return <form className="portal-form" onSubmit={submit}>
    <label>Division<select name="division" required defaultValue="agriculture"><option value="agriculture">Nexora Agri</option><option value="resources">Nexora Resource</option><option value="business">Nexora Business</option><option value="other">Other</option></select></label>
    <label>Subject<input name="subject" minLength={3} maxLength={120} required /></label>
    <label>What would you like to request?<textarea name="details" minLength={10} maxLength={5000} required /></label>
    <button className="portal-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Submit service request"}</button>
    <p className="portal-status" role="status" aria-live="polite">{message}</p>{error && <p className="portal-error" role="alert">{error}</p>}
  </form>;
}
