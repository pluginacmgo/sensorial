import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin";
import { encryptSettings } from "@/lib/integrations/encryption";
import { loadIntegrationSettings, type IntegrationSecrets } from "@/lib/integrations/settings";

const inputSchema = z.object({
  enabled: z.boolean(), environment: z.enum(["test", "production"]), mp_public_key: z.string().trim().max(300),
  card_enabled: z.boolean(), pix_enabled: z.boolean(), three_ds_enabled: z.boolean(), pix_discount_enabled: z.boolean(),
  pix_discount_percent: z.number().min(0).max(50), max_installments: z.number().int().min(1).max(12),
  shipping_enabled: z.boolean(), shipping_environment: z.enum(["sandbox", "production"]), shipping_origin_cep: z.string().trim().regex(/^(?:\d{5}-?\d{3})?$/), store_support_email: z.string().trim().email().max(200).or(z.literal("")), melhor_redirect_uri: z.string().trim().url().max(500).or(z.literal("")),
  mp_access_token: z.string().trim().max(1000).optional(), mp_webhook_secret: z.string().trim().max(500).optional(),
  melhor_access_token: z.string().trim().max(2000).optional(), melhor_refresh_token: z.string().trim().max(2000).optional(),
  melhor_client_id: z.string().trim().max(200).optional(), melhor_client_secret: z.string().trim().max(1000).optional(),
  clear_melhor_access_token: z.boolean().optional(), clear_melhor_refresh_token: z.boolean().optional(), clear_melhor_client_secret: z.boolean().optional(), clear_melhor_client_id: z.boolean().optional(), clear_mp_access_token: z.boolean().optional(),
  clear_mp_webhook_secret: z.boolean().optional(),
});

export async function GET() {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  try {
    const { settings, secrets } = await loadIntegrationSettings();
    return NextResponse.json({ settings, configured: {
      mp_access_token: Boolean(secrets.mp_access_token), mp_webhook_secret: Boolean(secrets.mp_webhook_secret),
      melhor_access_token: Boolean(secrets.melhor_access_token), melhor_refresh_token: Boolean(secrets.melhor_refresh_token),
      melhor_client_id: Boolean(secrets.melhor_client_id), melhor_client_secret: Boolean(secrets.melhor_client_secret),
    } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível carregar configurações." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "JSON inválido." }, { status: 400 }); }
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Confira os campos e limites das configurações." }, { status: 400 });
  const values = parsed.data;
  try {
    const { supabase, secrets: current } = await loadIntegrationSettings();
    const nextSecrets: IntegrationSecrets = {
      mp_access_token: values.clear_mp_access_token ? undefined : values.mp_access_token || current.mp_access_token,
      mp_webhook_secret: values.clear_mp_webhook_secret ? undefined : values.mp_webhook_secret || current.mp_webhook_secret,
      melhor_access_token: values.clear_melhor_access_token ? undefined : values.melhor_access_token || current.melhor_access_token,
      melhor_refresh_token: values.clear_melhor_refresh_token ? undefined : values.melhor_refresh_token || current.melhor_refresh_token,
      melhor_client_id: values.clear_melhor_client_id ? undefined : values.melhor_client_id || current.melhor_client_id,
      melhor_client_secret: values.clear_melhor_client_secret ? undefined : values.melhor_client_secret || current.melhor_client_secret,
    };
    const { mp_access_token: _mp, mp_webhook_secret: _hook, melhor_access_token: _shipping, melhor_refresh_token: _refresh, melhor_client_id: _clientId, melhor_client_secret: _clientSecret, clear_mp_access_token: _c1, clear_mp_webhook_secret: _c2, clear_melhor_access_token: _c3, clear_melhor_refresh_token: _c4, clear_melhor_client_secret: _c5, clear_melhor_client_id: _c6, ...publicConfig } = values;
    const { error } = await supabase.from("integration_settings").upsert({ id: true, public_config: publicConfig, encrypted_secrets: encryptSettings(nextSecrets), updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar. Confirme se a migration do checkout foi aplicada.");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar as configurações." }, { status: 503 });
  }
}
