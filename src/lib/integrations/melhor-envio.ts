import "server-only";
import { encryptSettings } from "@/lib/integrations/encryption";
import { loadIntegrationSettings, type IntegrationSecrets } from "@/lib/integrations/settings";

function expiresAt(token?: string) {
  if (!token) return 0;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : 0;
  } catch { return 0; }
}

export async function getMelhorEnvioAccessToken() {
  const config = await loadIntegrationSettings();
  const secrets = config.secrets;
  if (!secrets.melhor_access_token) throw new Error("Configure o token OAuth2 do Melhor Envio no admin.");
  if (expiresAt(secrets.melhor_access_token) > Date.now() + 120_000 || !expiresAt(secrets.melhor_access_token)) return secrets.melhor_access_token;
  if (!secrets.melhor_refresh_token || !secrets.melhor_client_id || !secrets.melhor_client_secret || !config.settings.melhor_redirect_uri || !config.settings.store_support_email) throw new Error("O token do Melhor Envio expirou. Reautorize a integração pelo admin.");

  const base = config.settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
  const form = new URLSearchParams({ grant_type: "refresh_token", refresh_token: secrets.melhor_refresh_token, client_id: secrets.melhor_client_id, client_secret: secrets.melhor_client_secret, redirect_uri: config.settings.melhor_redirect_uri });
  const response = await fetch(`${base}/oauth/token`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded", "User-Agent": `Sensorial (${config.settings.store_support_email})` }, body: form, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.access_token !== "string") {
    const latest = await loadIntegrationSettings();
    if (latest.secrets.melhor_access_token && expiresAt(latest.secrets.melhor_access_token) > Date.now() + 120_000) return latest.secrets.melhor_access_token;
    throw new Error("Não foi possível renovar a autorização do Melhor Envio. Reautorize no painel Melhor Envio e atualize os tokens no admin.");
  }
  const updated: IntegrationSecrets = { ...secrets, melhor_access_token: data.access_token, melhor_refresh_token: typeof data.refresh_token === "string" ? data.refresh_token : secrets.melhor_refresh_token };
  const { error } = await config.supabase.from("integration_settings").update({ encrypted_secrets: encryptSettings(updated), updated_at: new Date().toISOString() }).eq("id", true);
  if (error) throw new Error("A autorização foi renovada, mas não foi possível salvar os novos tokens. Verifique a chave de criptografia do servidor.");
  return updated.melhor_access_token!;
}
