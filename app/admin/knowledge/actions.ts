"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

const knowledgeSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(160),
  content: z.string().trim().min(10).max(12000),
  published: z.boolean(),
});
function parse(formData: FormData) {
  return knowledgeSchema.safeParse({
    id: String(formData.get("documentId") || "") || undefined,
    slug: formData.get("slug"), title: formData.get("title"), content: formData.get("content"),
    published: formData.get("published") === "on",
  });
}

export async function createKnowledgeDocument(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success) return;
  const { supabase, user } = await requireAdmin();
  const document = parsed.data;
  const { error } = await supabase.from("knowledge_documents").insert({ slug: document.slug, title: document.title, content: document.content, is_published: document.published });
  if (error) throw new Error("The knowledge source could not be created.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "knowledge.created", entity_type: "knowledge_document", details: { slug: document.slug } });
  revalidatePath("/admin/knowledge");
}

export async function updateKnowledgeDocument(formData: FormData) {
  const parsed = parse(formData);
  if (!parsed.success || !parsed.data.id) return;
  const { supabase, user } = await requireAdmin();
  const { id, ...document } = parsed.data;
  const { error } = await supabase.from("knowledge_documents").update({ slug: document.slug, title: document.title, content: document.content, is_published: document.published }).eq("id", id);
  if (error) throw new Error("The knowledge source could not be updated.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "knowledge.updated", entity_type: "knowledge_document", entity_id: id, details: { slug: document.slug } });
  revalidatePath("/admin/knowledge");
}
