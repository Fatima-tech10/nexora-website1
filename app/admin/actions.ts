"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { inquiryStatusSchema } from "@/lib/validation";

export async function updateInquiryStatus(formData: FormData) {
  const id = String(formData.get("inquiryId") || "");
  const status = inquiryStatusSchema.safeParse(formData.get("status"));
  if (!/^[0-9a-f-]{36}$/i.test(id) || !status.success) return;
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("customer_inquiries").update({ status: status.data }).eq("id", id);
  if (error) throw new Error("The inquiry status could not be updated.");
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function addInquiryNote(formData: FormData) {
  const inquiryId = String(formData.get("inquiryId") || "");
  const note = String(formData.get("note") || "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(inquiryId) || note.length < 1 || note.length > 5000) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("inquiry_notes").insert({ inquiry_id: inquiryId, author_id: user.id, note });
  if (error) throw new Error("The internal note could not be saved.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "inquiry.note_added", entity_type: "customer_inquiry", entity_id: inquiryId, details: {} });
  revalidatePath("/admin");
}

export async function updateServiceRequestStatus(formData: FormData) {
  const id = String(formData.get("requestId") || "");
  const status = inquiryStatusSchema.safeParse(formData.get("status"));
  if (!/^[0-9a-f-]{36}$/i.test(id) || !status.success) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("service_requests").update({ status: status.data }).eq("id", id);
  if (error) throw new Error("The service request status could not be updated.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "service_request.status_changed", entity_type: "service_request", entity_id: id, details: { to: status.data } });
  revalidatePath("/admin");
  revalidatePath("/dashboard");
}
