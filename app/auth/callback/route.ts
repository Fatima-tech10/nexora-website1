import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safePath(path: string | null) {
  if (!path || path.includes("\\") || path.startsWith("//")) return "/dashboard";
  if (path === "/update-password" || path === "/dashboard" || path.startsWith("/dashboard/")) return path;
  return "/dashboard";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = safePath(request.nextUrl.searchParams.get("next"));
  const supabase = await createSupabaseServerClient();
  if (!code || !supabase) return NextResponse.redirect(new URL("/login?notice=verification-link-invalid", request.url));
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?notice=verification-link-expired", request.url));
  return NextResponse.redirect(new URL(destination, request.url));
}
