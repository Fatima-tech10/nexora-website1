"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const serviceSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().max(500),
  body: z.string().trim().max(10000),
  division: z.string().uuid().optional(),
  isPublished: z.boolean(),
});

function parseService(formData: FormData) {
  return serviceSchema.safeParse({
    id: String(formData.get("serviceId") || "") || undefined,
    slug: formData.get("slug"),
    title: formData.get("title"),
    summary: formData.get("summary"),
    body: formData.get("body"),
    division: String(formData.get("divisionId") || "") || undefined,
    isPublished: formData.get("isPublished") === "on",
  });
}

export async function createService(formData: FormData) {
  const parsed = parseService(formData);
  if (!parsed.success) return;
  const { supabase, user } = await requireAdmin();
  const values = parsed.data;
  const { error } = await supabase.from("services").insert({
    slug: values.slug, title: values.title, summary: values.summary, body: values.body,
    division_id: values.division || null, is_published: values.isPublished,
  });
  if (error) throw new Error("The service could not be saved.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "service.created", entity_type: "service", details: { slug: values.slug } });
  revalidatePath("/admin/services");
  revalidatePath("/services");
}

export async function updateService(formData: FormData) {
  const parsed = parseService(formData);
  if (!parsed.success || !parsed.data.id) return;
  const { supabase, user } = await requireAdmin();
  const { id, ...values } = parsed.data;
  const { error } = await supabase.from("services").update({
    slug: values.slug, title: values.title, summary: values.summary, body: values.body,
    division_id: values.division || null, is_published: values.isPublished,
  }).eq("id", id);
  if (error) throw new Error("The service could not be updated.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "service.updated", entity_type: "service", entity_id: id, details: { slug: values.slug } });
  revalidatePath("/admin/services");
  revalidatePath(`/services/${values.slug}`);
  revalidatePath("/services");
}
