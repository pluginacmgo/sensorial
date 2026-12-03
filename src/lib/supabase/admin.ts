import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getAdminContext() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    const userId = typeof claims?.sub === "string" ? claims.sub : null;

    if (error || !userId) return null;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", userId)
      .maybeSingle();

    if (profileError || profile?.role !== "admin") return null;
    return { supabase, userId, profile };
  } catch {
    // Auth/network failures should behave like an expired session, not break the RSC render.
    return null;
  }
}

export async function requireAdmin() {
  const context = await getAdminContext();
  if (!context) redirect("/admin/login?denied=1");
  return context;
}
