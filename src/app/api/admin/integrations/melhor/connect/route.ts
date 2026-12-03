import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminContext } from "@/lib/supabase/admin";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

export async function GET(request: NextRequest) {
  const context = await getAdminContext();
  if (!context) return NextResponse.redirect(new URL("/admin/login", request.url));
  try {
    const { settings, secrets } = await loadIntegrationSettings();
    if (!secrets.melhor_client_id || !secrets.melhor_client_secret || !settings.melhor_redirect_uri || !settings.store_support_email) throw new Error("Salve Client ID, Client Secret, callback e e-mail de suporte antes de conectar.");
    const state = randomUUID();
    const base = settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
    const authorize = new URL(`${base}/oauth/authorize`);
    authorize.searchParams.set("client_id", secrets.melhor_client_id);
    authorize.searchParams.set("redirect_uri", settings.melhor_redirect_uri);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("scope", "shipping-calculate");
    authorize.searchParams.set("state", state);
    const response = NextResponse.redirect(authorize);
    response.cookies.set("sensorial-melhor-state", state, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", maxAge: 600, path: "/api/admin/integrations/melhor/callback" });
    return response;
  } catch (error) {
    const target = new URL("/admin/configuracoes", request.url);
    target.searchParams.set("melhor", "setup-error");
    target.searchParams.set("message", error instanceof Error ? error.message : "Configuração inválida.");
    return NextResponse.redirect(target);
  }
}
