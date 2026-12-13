import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const env = getSupabasePublicEnv();
  if (!env) return [{ url: baseUrl, lastModified: new Date() }, { url: `${baseUrl}/insights` }, { url: `${baseUrl}/services` }];
  const supabase = createClient(env.url, env.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const [{ data: pages }, { data: services }] = await Promise.all([
    supabase.from("content_pages").select("slug, updated_at").eq("is_published", true),
    supabase.from("services").select("slug, updated_at").eq("is_published", true),
  ]);
  return [
    { url: baseUrl, lastModified: new Date() },
    { url: `${baseUrl}/insights` },
    { url: `${baseUrl}/services` },
    ...(pages || []).map((page) => ({ url: `${baseUrl}/insights/${page.slug}`, lastModified: new Date(page.updated_at) })),
    ...(services || []).map((service) => ({ url: `${baseUrl}/services/${service.slug}`, lastModified: new Date(service.updated_at) })),
  ];
}
