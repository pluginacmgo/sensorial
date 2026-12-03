import { NextRequest, NextResponse } from "next/server";
import { getAdminContext } from "@/lib/supabase/admin";
import { encryptSettings } from "@/lib/integrations/encryption";
import { loadIntegrationSettings, type IntegrationSecrets } from "@/lib/integrations/settings";

function adminReturn(request: NextRequest, result: string) {
  const target = new URL("/admin/configuracoes", request.url);
  target.searchParams.set("melhor", result);
  const response = NextResponse.redirect(target);
  response.cookies.set("sensorial-melhor-state", "", { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", maxAge: 0, path: "/api/admin/integrations/melhor/callback" });
  return response;
}

export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return NextResponse.redirect(new URL("/admin/login", request.url));
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("sensorial-melhor-state")?.value;
  const code = request.nextUrl.searchParams.get("code");
  if (!state || !expectedState || state !== expectedState) return adminReturn(request, "state-error");
  if (!code || request.nextUrl.searchParams.has("error")) return adminReturn(request, "authorization-error");
  try {
    const config = await loadIntegrationSettings();
    const { settings, secrets, supabase } = config;
    if (!secrets.melhor_client_id || !secrets.melhor_client_secret || !settings.melhor_redirect_uri || !settings.store_support_email) return adminReturn(request, "setup-error");
    const base = settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
    const body = new URLSearchParams({ grant_type: "authorization_code", client_id: secrets.melhor_client_id, client_secret: secrets.melhor_client_secret, redirect_uri: settings.melhor_redirect_uri, code });
    const tokenResponse = await fetch(`${base}/oauth/token`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded", "User-Agent": `Sensorial (${settings.store_support_email})` }, body, cache: "no-store" });
    const tokens = await tokenResponse.json().catch(() => null);
    if (!tokenResponse.ok || typeof tokens?.access_token !== "string" || typeof tokens?.refresh_token !== "string") {
      if (tokens?.error === "invalid_client") return adminReturn(request, "client-error");
      if (tokens?.error === "invalid_grant") return adminReturn(request, "code-error");
      return adminReturn(request, "token-error");
    }
    const nextSecrets: IntegrationSecrets = { ...secrets, melhor_access_token: tokens.access_token, melhor_refresh_token: tokens.refresh_token };
    const { error } = await supabase.from("integration_settings").update({ encrypted_secrets: encryptSettings(nextSecrets), updated_at: new Date().toISOString() }).eq("id", true);
    if (error) return adminReturn(request, "save-error");
    return adminReturn(request, "connected");
  } catch { return adminReturn(request, "token-error"); }
}
