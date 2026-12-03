import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getVerifiedCustomer() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user?.id || !user.email || !user.email_confirmed_at) return null;
  return { supabase, user };
}
