"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";

export async function createContentPage(formData: FormData) {
  const parsed = z.object({
    slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().trim().min(2).max(160),
    summary: z.string().trim().max(500),
  }).safeParse({ slug: formData.get("slug"), title: formData.get("title"), summary: formData.get("summary") });
  if (!parsed.success) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("content_pages").insert(parsed.data);
  if (error) throw new Error("The content page could not be created.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "content.page_created", entity_type: "content_page", details: { slug: parsed.data.slug } });
  revalidatePath("/admin/content");
  revalidatePath("/insights");
}

export async function saveContentBlock(formData: FormData) {
  const parsed = z.object({
    pageId: z.string().uuid(),
    blockKey: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    heading: z.string().trim().max(160),
    body: z.string().trim().max(12000),
    sortOrder: z.coerce.number().int().min(0).max(500),
  }).safeParse({
    pageId: formData.get("pageId"), blockKey: formData.get("blockKey"), heading: formData.get("heading"),
    body: formData.get("body"), sortOrder: formData.get("sortOrder"),
  });
  if (!parsed.success) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("content_blocks").upsert({
    page_id: parsed.data.pageId, block_key: parsed.data.blockKey, heading: parsed.data.heading,
    body: parsed.data.body, sort_order: parsed.data.sortOrder,
  }, { onConflict: "page_id,block_key" });
  if (error) throw new Error("The content block could not be saved.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "content.block_saved", entity_type: "content_page", entity_id: parsed.data.pageId, details: { block_key: parsed.data.blockKey } });
  revalidatePath("/admin/content");
  revalidatePath("/insights");
}

export async function setContentPublished(formData: FormData) {
  const parsed = z.object({ pageId: z.string().uuid(), published: z.enum(["true", "false"]) }).safeParse({
    pageId: formData.get("pageId"), published: formData.get("published"),
  });
  if (!parsed.success) return;
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("content_pages").update({
    is_published: parsed.data.published === "true",
    published_at: parsed.data.published === "true" ? new Date().toISOString() : null,
  }).eq("id", parsed.data.pageId);
  if (error) throw new Error("The page publication status could not be changed.");
  await supabase.from("activity_logs").insert({ actor_id: user.id, action: "content.page_visibility_changed", entity_type: "content_page", entity_id: parsed.data.pageId, details: { published: parsed.data.published === "true" } });
  revalidatePath("/admin/content");
  revalidatePath("/insights");
}
