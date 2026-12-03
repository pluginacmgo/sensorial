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
        else if (!settings.shipping_origin_cep) { results.melhor_envio = "Informe o CEP de origem da loja"; }
        else {
          const accessToken = await getMelhorEnvioAccessToken();
          const base = settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
          const response = await fetch(`${base}/api/v2/me/shipment/calculate`, {
            method: "POST", cache: "no-store",
            headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json", "Content-Type": "application/json", "User-Agent": `Sensorial (${settings.store_support_email})` },
            body: JSON.stringify({
              from: { postal_code: settings.shipping_origin_cep.replace(/\D/g, "") },
              to: { postal_code: "01018020" },
              products: [{ id: "sensorial-connection-check", width: 15, height: 10, length: 20, weight: 0.25, insurance_value: 10, quantity: 1 }],
              options: { receipt: false, own_hand: false },
            }),
          });
          results.melhor_envio = response.ok
            ? "Conectado · escopo de cotação validado"
            : response.status === 401
              ? "Access Token recusado pelo Melhor Envio"
              : response.status === 403
                ? "Token válido, mas sem permissão shipping-calculate; reconecte o app autorizando essa permissão"
                : `Token recebido, mas a cotação de teste falhou (HTTP ${response.status}); confira o CEP de origem e o ambiente`;
        }
      }
    } else results.melhor_envio = "Cotação desativada";
    const success = results.mercado_pago === "Conectado" && (!settings.shipping_enabled || results.melhor_envio?.startsWith("Conectado"));
    return NextResponse.json({ success, results }, { status: success ? 200 : 422 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível testar as credenciais." }, { status: 503 }); }
}
