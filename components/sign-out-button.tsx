"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return setError("Authentication is not configured.");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) return setError("Could not sign out. Please try again.");
    router.replace("/");
  }
  return <span><button className="portal-link" type="button" onClick={signOut}>Sign out</button>{error && <span className="portal-error"> {error}</span>}</span>;
}
