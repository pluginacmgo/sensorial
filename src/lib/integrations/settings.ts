import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { decryptSettings } from "@/lib/integrations/encryption";

export type StoreSettings = {
  enabled: boolean;
  environment: "test" | "production";
  mp_public_key: string;
  card_enabled: boolean;
  pix_enabled: boolean;
  three_ds_enabled: boolean;
  pix_discount_enabled: boolean;
  pix_discount_percent: number;
  max_installments: number;
  shipping_enabled: boolean;
  shipping_environment: "sandbox" | "production";
  shipping_origin_cep: string;
  store_support_email: string;
  melhor_redirect_uri: string;
};
export type IntegrationSecrets = { mp_access_token?: string; mp_webhook_secret?: string; melhor_access_token?: string; melhor_refresh_token?: string; melhor_client_id?: string; melhor_client_secret?: string };
export const defaultSettings: StoreSettings = {
  enabled: false, environment: "test", mp_public_key: "", card_enabled: true, pix_enabled: true, three_ds_enabled: true,
  pix_discount_enabled: false, pix_discount_percent: 0, max_installments: 12,
  shipping_enabled: false, shipping_environment: "sandbox", shipping_origin_cep: "", store_support_email: "", melhor_redirect_uri: "",
};

export async function loadIntegrationSettings() {
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("integration_settings").select("public_config,encrypted_secrets").eq("id", true).maybeSingle();
  if (error) throw new Error("Não foi possível ler as configurações de checkout. Aplique as migrations do Supabase.");
  const settings = { ...defaultSettings, ...(data?.public_config as Partial<StoreSettings> | null) } as StoreSettings;
  const secrets = decryptSettings<IntegrationSecrets>(data?.encrypted_secrets);
  return { supabase, settings, secrets };
}
