import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/supabase/admin";
import { loadIntegrationSettings } from "@/lib/integrations/settings";
import { getMelhorEnvioAccessToken } from "@/lib/integrations/melhor-envio";

export async function POST() {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  try {
    const { settings, secrets } = await loadIntegrationSettings();
    const results: Record<string, string> = {};
    if (secrets.mp_access_token) {
      const response = await fetch("https://api.mercadopago.com/users/me", { headers: { Authorization: `Bearer ${secrets.mp_access_token}` }, cache: "no-store" });
      results.mercado_pago = response.ok ? "Conectado" : "Access Token recusado";
    } else results.mercado_pago = "Access Token não configurado";
    if (settings.shipping_enabled) {
      if (!secrets.melhor_access_token) results.melhor_envio = "Access Token não configurado";
      else {
        if (!settings.store_support_email) { results.melhor_envio = "Informe o e-mail de suporte da loja"; }
        else {
          const accessToken = await getMelhorEnvioAccessToken();
          const base = settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
          const response = await fetch(`${base}/api/v2/me`, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json", "User-Agent": `Sensorial (${settings.store_support_email})` }, cache: "no-store" });
          results.melhor_envio = response.ok ? "Conectado" : "Token recusado ou escopo shipping-calculate ausente";
        }
      }
    } else results.melhor_envio = "Cotação desativada";
    const success = results.mercado_pago === "Conectado" && (!settings.shipping_enabled || results.melhor_envio === "Conectado");
    return NextResponse.json({ success, results }, { status: success ? 200 : 422 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível testar as credenciais." }, { status: 503 }); }
}
