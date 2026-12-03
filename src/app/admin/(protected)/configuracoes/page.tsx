import { Settings } from "lucide-react";
import { IntegrationSettingsForm } from "@/components/admin/integration-settings-form";
import { requireAdmin } from "@/lib/supabase/admin";
import { defaultSettings, loadIntegrationSettings } from "@/lib/integrations/settings";

export default async function AdminSettingsPage() {
  await requireAdmin();
  let settings = defaultSettings;
  let configured = { mp_access_token: false, mp_webhook_secret: false, melhor_access_token: false, melhor_refresh_token: false, melhor_client_id: false, melhor_client_secret: false };
  let setupError = "";
  try {
    const result = await loadIntegrationSettings();
    settings = result.settings;
    configured = { mp_access_token: Boolean(result.secrets.mp_access_token), mp_webhook_secret: Boolean(result.secrets.mp_webhook_secret), melhor_access_token: Boolean(result.secrets.melhor_access_token), melhor_refresh_token: Boolean(result.secrets.melhor_refresh_token), melhor_client_id: Boolean(result.secrets.melhor_client_id), melhor_client_secret: Boolean(result.secrets.melhor_client_secret) };
  } catch (error) { setupError = error instanceof Error ? error.message : "Configurações indisponíveis."; }

  return <>
    <header className="mb-8"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]"><Settings size={14}/> Loja e checkout</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Configurações</h1><p className="mt-2 text-sm text-[#817a8d]">Pagamentos, desconto Pix e frete no mesmo lugar.</p></header>
    {setupError && <div className="mb-6 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm leading-6 text-[#81453c]">{setupError} Verifique as migrations e as variáveis do servidor.</div>}
    <IntegrationSettingsForm initial={settings} configured={configured}/>
  </>;
}
