"use client";

import { FormEvent, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { inquirySchema } from "@/lib/validation";

export function InquiryForm({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    const values = new FormData(form);
    const parsed = inquirySchema.safeParse({
      division: values.get("division"),
      subject: values.get("subject"),
      message: values.get("message"),
    });
    if (!parsed.success) {
      setError("Check the division, subject, and message. The message needs at least 10 characters.");
      setBusy(false);
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("The inquiry database is not connected yet. Please use the email contact option.");
      setBusy(false);
      return;
    }
    try {
      const { data: divisions } = await supabase.from("business_divisions").select("id").eq("slug", parsed.data.division).limit(1);
      const { error: insertError } = await supabase.from("customer_inquiries").insert({
        submitted_by: userId,
        division_id: divisions?.[0]?.id ?? null,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: "new",
        source: "customer_portal",
      });
      if (insertError) setError("The inquiry could not be saved. Please try again or email Nexora.");
      else { form.reset(); setMessage("Your inquiry was saved. You can track its status from your dashboard."); }
    } catch {
      setError("The inquiry could not be saved. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  return (
    <form className="portal-form" onSubmit={submit}>
      <label>Division
        <select name="division" required defaultValue="agriculture">
          <option value="agriculture">Nexora Agri</option>
          <option value="resources">Nexora Resource</option>
          <option value="business">Nexora Business</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>Subject<input name="subject" minLength={3} maxLength={120} required /></label>
      <label>Inquiry<textarea name="message" minLength={10} maxLength={5000} required /></label>
      <button className="portal-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Submit inquiry"}</button>
      <p className="portal-status" role="status" aria-live="polite">{message}</p>
      {error && <p className="portal-error" role="alert">{error}</p>}
    </form>
  );
}
