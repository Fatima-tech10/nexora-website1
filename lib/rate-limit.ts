import { createHmac } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function checkRateLimit(request: Request, endpoint: string, limit: number) {
  const secret = process.env.RATE_LIMIT_SECRET;
  const admin = createSupabaseAdminClient();
  if (!secret || !admin) return { ok: false as const, reason: "not-configured" as const };

  const netlifyIp = request.headers.get("x-nf-client-connection-ip");
  const developmentIp = process.env.NODE_ENV === "development" ? "local-development" : null;
  const ip = netlifyIp || developmentIp;
  if (!ip) return { ok: false as const, reason: "client-address-unavailable" as const };

  const key = createHmac("sha256", secret).update(ip).digest("hex");
  const { data, error } = await admin.rpc("consume_rate_limit", {
    p_key: key,
    p_endpoint: endpoint,
    p_limit: limit,
    p_window_seconds: 3600,
  });
  if (error) return { ok: false as const, reason: "rate-limit-unavailable" as const };
  return { ok: data === true as const, reason: data === true ? "allowed" as const : "limited" as const };
}
