import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";
import { checkRateLimit } from "@/lib/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 12_000) return NextResponse.json({ error: "The form is too large." }, { status: 413 });
  let raw: unknown;
  try {
    const text = await request.text();
    if (text.length > 12_000) return NextResponse.json({ error: "The form is too large." }, { status: 413 });
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Please check the form and try again." }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Please complete each field with valid information." }, { status: 400 });
  if (parsed.data.company.trim() || parsed.data.botField.trim()) return NextResponse.json({ ok: true });

  const rate = await checkRateLimit(request, "contact", 5);
  if (!rate.ok) {
    const status = rate.reason === "limited" ? 429 : 503;
    return NextResponse.json({ error: status === 429 ? "Please wait before sending another message." : "The contact form is temporarily unavailable. Please email monijasikandar688@gmail.com." }, { status });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "The contact form is not connected yet. Please email monijasikandar688@gmail.com." }, { status: 503 });
  const { error } = await admin.from("customer_inquiries").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    interest: parsed.data.interest,
    subject: `Website contact: ${parsed.data.interest}`,
    message: parsed.data.message,
    status: "new",
    source: "public_contact",
  });
  if (error) {
    console.error("Contact inquiry could not be stored", error.code);
    return NextResponse.json({ error: "The message could not be saved. Please email monijasikandar688@gmail.com." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
