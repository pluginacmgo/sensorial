"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, LockKeyhole, Save } from "lucide-react";
import type { StoreSettings } from "@/lib/integrations/settings";

type Configured = { mp_access_token: boolean; mp_webhook_secret: boolean; melhor_access_token: boolean; melhor_refresh_token: boolean; melhor_client_id: boolean; melhor_client_secret: boolean };
const inputClass = "mt-2 w-full rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-sm outline-none transition focus:border-[#5b3cc4]";

export function IntegrationSettingsForm({ initial, configured, webhookUrl, callbackUrl: initialCallbackUrl }: { initial: StoreSettings; configured: Configured; webhookUrl: string; callbackUrl: string }) {
  const [error, setError] = useState(""); const [saved, setSaved] = useState(false); const [pending, setPending] = useState(false);
  const [checking, setChecking] = useState(false); const [connection, setConnection] = useState(""); const [copiedWebhook, setCopiedWebhook] = useState(false); const [callbackUrl, setCallbackUrl] = useState(initialCallbackUrl);
  const [clearSecrets, setClearSecrets] = useState({ mp_access_token: false, mp_webhook_secret: false, melhor_access_token: false, melhor_client_id: false, melhor_client_secret: false });
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("melhor");
    const messages: Record<string, string> = { connected: "Conta Melhor Envio conectada e tokens protegidos salvos.", "state-error": "A validação de segurança da autorização expirou. Tente conectar novamente.", "authorization-error": "A autorização do Melhor Envio foi recusada ou não retornou código.", "client-error": "O Melhor Envio recusou as credenciais do app. Confirme se Client ID e Secret pertencem ao ambiente selecionado e se o callback cadastrado coincide exatamente.", "code-error": "O código OAuth expirou ou já foi usado. Inicie a conexão novamente.", "token-error": "Não foi possível trocar o código por tokens. Revise ambiente e credenciais OAuth.", "save-error": "A autorização ocorreu, mas não foi possível salvar os tokens.", "setup-error": "Salve Client ID, Client Secret, callback e e-mail antes de conectar." };
    if (status) setConnection(messages[status] || "Não foi possível conectar ao Melhor Envio.");
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaved(false); setPending(true);
    const f = new FormData(event.currentTarget);
    const body = {
      enabled: f.get("enabled") === "on", environment: String(f.get("environment")), mp_public_key: String(f.get("mp_public_key") || ""),
      card_enabled: f.get("card_enabled") === "on", pix_enabled: f.get("pix_enabled") === "on", pix_discount_enabled: f.get("pix_discount_enabled") === "on",
      three_ds_enabled: f.get("three_ds_enabled") === "on",
      pix_discount_percent: Number(f.get("pix_discount_percent") || 0), max_installments: Number(f.get("max_installments") || 12),
      shipping_enabled: f.get("shipping_enabled") === "on", shipping_environment: String(f.get("shipping_environment")), shipping_origin_cep: String(f.get("shipping_origin_cep") || ""),
      store_support_email: String(f.get("store_support_email") || ""),
      melhor_redirect_uri: String(f.get("melhor_redirect_uri") || ""),
      mp_access_token: String(f.get("mp_access_token") || ""), mp_webhook_secret: String(f.get("mp_webhook_secret") || ""),
      melhor_access_token: String(f.get("melhor_access_token") || ""),
      melhor_client_id: String(f.get("melhor_client_id") || ""), melhor_client_secret: String(f.get("melhor_client_secret") || ""),
      clear_mp_access_token: clearSecrets.mp_access_token, clear_mp_webhook_secret: clearSecrets.mp_webhook_secret,
      clear_melhor_access_token: clearSecrets.melhor_access_token,
      clear_melhor_client_id: clearSecrets.melhor_client_id, clear_melhor_client_secret: clearSecrets.melhor_client_secret,
    };
    try {
      const response = await fetch("/api/admin/integrations", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Não foi possível salvar."); setSaved(true); window.setTimeout(() => window.location.reload(), 900);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Erro ao salvar configurações."); }
    finally { setPending(false); }
  }
  async function validate() {
    setChecking(true); setConnection("");
    try { const response = await fetch("/api/admin/integrations/validate", { method: "POST" }); const data = await response.json(); if (!response.ok) throw new Error(Object.values(data.results ?? {}).join(" · ") || data.error || "Falha ao validar credenciais."); setConnection(Object.entries(data.results ?? {}).map(([name, value]) => `${name === "mercado_pago" ? "Mercado Pago" : "Melhor Envio"}: ${value}`).join(" · ")); }
    catch (caught) { setConnection(caught instanceof Error ? caught.message : "Não foi possível testar agora."); }
    finally { setChecking(false); }
  }
  async function copyWebhookUrl() {
    try { await navigator.clipboard.writeText(webhookUrl); setCopiedWebhook(true); window.setTimeout(() => setCopiedWebhook(false), 1800); }
    catch { setError("Não foi possível copiar a URL. Selecione e copie o endereço exibido."); }
  }
  return <form onSubmit={submit} className="space-y-6">
    <section className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
      <div className="mb-6 flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e8e0ff] text-[#5b3cc4]"><LockKeyhole size={18}/></span><div><h2 className="display text-xl font-bold">Mercado Pago</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">Chaves secretas são criptografadas antes de salvar. O painel nunca as mostra novamente.</p></div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-semibold text-[#514b60]">Ambiente<select name="environment" defaultValue={initial.environment} className={inputClass}><option value="test">Teste</option><option value="production">Produção</option></select></label>
        <label className="flex items-center gap-3 rounded-xl bg-[#f6f3ff] p-3 text-xs font-semibold"><input type="checkbox" name="enabled" defaultChecked={initial.enabled} className="h-4 w-4 accent-[#5b3cc4]"/> Ativar checkout Mercado Pago</label>
        <label className="text-xs font-semibold text-[#514b60]">Public Key<input name="mp_public_key" defaultValue={initial.mp_public_key} autoComplete="off" className={inputClass} placeholder="APP_USR-..."/></label>
        <label className="text-xs font-semibold text-[#514b60]">Access Token {configured.mp_access_token && <span className="text-[#536512]">· configurado</span>}<input name="mp_access_token" type="password" autoComplete="new-password" className={inputClass} placeholder={configured.mp_access_token ? "Deixe em branco para manter" : "APP_USR-..."}/>{configured.mp_access_token && <ClearSecret checked={clearSecrets.mp_access_token} onChange={value => setClearSecrets(old => ({ ...old, mp_access_token: value }))}/>}</label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Segredo da assinatura do webhook {configured.mp_webhook_secret && <span className="text-[#536512]">· configurado</span>}<input name="mp_webhook_secret" type="password" autoComplete="new-password" className={inputClass} placeholder={configured.mp_webhook_secret ? "Deixe em branco para manter" : "Segredo do painel do Mercado Pago"}/>{configured.mp_webhook_secret && <ClearSecret checked={clearSecrets.mp_webhook_secret} onChange={value => setClearSecrets(old => ({ ...old, mp_webhook_secret: value }))}/>}</label>
        <Toggle name="card_enabled" checked={initial.card_enabled} label="Aceitar cartão"/><Toggle name="pix_enabled" checked={initial.pix_enabled} label="Aceitar Pix"/>
        <Toggle name="three_ds_enabled" checked={initial.three_ds_enabled} label="Autenticação 3DS baseada em risco"/>
        <label className="text-xs font-semibold text-[#514b60]">Máximo de parcelas estimadas<select name="max_installments" defaultValue={initial.max_installments} className={inputClass}>{Array.from({ length: 12 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}x</option>)}</select></label>
        <div className="grid grid-cols-[1fr_auto] items-end gap-3"><label className="text-xs font-semibold text-[#514b60]">Desconto Pix (%)<input name="pix_discount_percent" type="number" min="0" max="50" step="0.1" defaultValue={initial.pix_discount_percent} className={inputClass}/></label><label className="mb-3 flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="pix_discount_enabled" defaultChecked={initial.pix_discount_enabled} className="h-4 w-4 accent-[#5b3cc4]"/> Ativo</label></div>
      </div>
      <p className="mt-4 rounded-xl bg-[#f6f3ff] p-3 text-[11px] leading-5 text-[#716b80]">O desconto Pix incide apenas sobre os produtos. O frete fica fora do desconto. Segredos permanecem no backend e nunca são enviados ao navegador.</p>
      <div className="mt-4 rounded-xl border border-[#eee8f4] bg-white p-3 text-[11px] leading-5 text-[#716b80]">URL do webhook Mercado Pago · configure-a no painel do provedor e habilite eventos de Order:<div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 break-all font-mono text-[#5b3cc4]">{webhookUrl}</code><button type="button" onClick={copyWebhookUrl} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#f1ecff] px-3 py-2 font-bold text-[#5b3cc4]" aria-label="Copiar URL do webhook">{copiedWebhook ? <Check size={14}/> : <Copy size={14}/>}<span>{copiedWebhook ? "Copiada" : "Copiar"}</span></button></div></div>
    </section>
    <section className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="display text-xl font-bold">Melhor Envio</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">A cotação usa peso e dimensões cadastrados nos produtos e o CEP de origem abaixo.</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${configured.melhor_access_token ? "bg-[#eff5d4] text-[#536512]" : "bg-[#fff0ed] text-[#a74438]"}`}>{configured.melhor_access_token ? "Conta conectada" : "Conta não conectada"}</span></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="flex items-center gap-3 rounded-xl bg-[#f6f3ff] p-3 text-xs font-semibold sm:col-span-2"><input type="checkbox" name="shipping_enabled" defaultChecked={initial.shipping_enabled} className="h-4 w-4 accent-[#5b3cc4]"/> Ativar cotação de frete</label>
        <label className="text-xs font-semibold text-[#514b60]">Ambiente<select name="shipping_environment" defaultValue={initial.shipping_environment} className={inputClass}><option value="sandbox">Sandbox</option><option value="production">Produção</option></select></label>
        <label className="text-xs font-semibold text-[#514b60]">CEP de origem<input name="shipping_origin_cep" defaultValue={initial.shipping_origin_cep} inputMode="numeric" maxLength={9} className={inputClass} placeholder="00000-000"/></label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">E-mail de suporte (identificação exigida pelo Melhor Envio)<input name="store_support_email" type="email" defaultValue={initial.store_support_email} className={inputClass} placeholder="suporte@sualoja.com.br"/></label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Callback OAuth (cadastre esta URL no aplicativo Melhor Envio)<input name="melhor_redirect_uri" value={callbackUrl || initial.melhor_redirect_uri} onChange={event => setCallbackUrl(event.target.value)} className={inputClass} placeholder="https://sualoja.com.br/api/admin/integrations/melhor/callback"/></label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Access Token {configured.melhor_access_token && <span className="text-[#536512]">· configurado</span>}<input name="melhor_access_token" type="password" autoComplete="new-password" className={inputClass} placeholder={configured.melhor_access_token ? "Deixe em branco para manter o token atual" : "Cole o Access Token do Melhor Envio"}/>{configured.melhor_access_token && <ClearSecret checked={clearSecrets.melhor_access_token} onChange={value => setClearSecrets(old => ({ ...old, melhor_access_token: value }))}/>}<span className="mt-1 block text-[10px] font-normal leading-4 text-[#817a8d]">Se você só tem esse token, pode usá-lo aqui. Sem OAuth, talvez precise atualizá-lo manualmente quando expirar.</span></label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Client ID {configured.melhor_client_id && <span className="text-[#536512]">· configurado</span>}<input name="melhor_client_id" autoComplete="off" className={inputClass} placeholder={configured.melhor_client_id ? "Deixe em branco para manter" : "ID do aplicativo OAuth2"}/>{configured.melhor_client_id && <ClearSecret checked={clearSecrets.melhor_client_id} onChange={value => setClearSecrets(old => ({ ...old, melhor_client_id: value }))}/>}</label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Client Secret {configured.melhor_client_secret && <span className="text-[#536512]">· configurado</span>}<input name="melhor_client_secret" type="password" autoComplete="new-password" className={inputClass} placeholder={configured.melhor_client_secret ? "Deixe em branco para manter" : "Secret do aplicativo Melhor Envio"}/>{configured.melhor_client_secret && <ClearSecret checked={clearSecrets.melhor_client_secret} onChange={value => setClearSecrets(old => ({ ...old, melhor_client_secret: value }))}/>}</label>
        <p className="sm:col-span-2 rounded-xl bg-[#f6f3ff] p-3 text-[11px] leading-5 text-[#716b80]">Com apenas o Access Token, a loja consulta as cotações. Para renovar tokens expirados automaticamente, configure também Client ID, Client Secret e callback e conecte a conta.</p>
      </div>
      <button type="button" onClick={() => window.location.assign("/api/admin/integrations/melhor/connect")} className="mt-4 flex h-11 w-full items-center justify-center rounded-full bg-[#e8e0ff] text-sm font-bold text-[#5b3cc4]">Conectar conta Melhor Envio</button>
    </section>
    <button type="button" onClick={validate} disabled={checking} className="flex h-11 w-full items-center justify-center rounded-full border border-[#5b3cc4] text-sm font-bold text-[#5b3cc4] disabled:opacity-60">{checking ? "Testando conexão…" : "Testar credenciais salvas"}</button>
    {connection && <p role="status" className="rounded-xl bg-[#f1ecff] px-4 py-3 text-xs text-[#514b60]">{connection}</p>}
    {error && <p role="alert" className="rounded-xl bg-[#fff0ed] px-4 py-3 text-sm text-[#a74438]">{error}</p>}
    {saved && <p role="status" className="flex items-center gap-2 rounded-xl bg-[#eff5d4] px-4 py-3 text-sm font-semibold text-[#536512]"><Check size={16}/> Configurações salvas.</p>}
    <button disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white transition hover:bg-[#462b9f] disabled:opacity-60"><Save size={16}/>{pending ? "Salvando..." : "Salvar configurações"}</button>
  </form>;
}

function Toggle({ name, checked, label }: { name: string; checked: boolean; label: string }) { return <label className="flex items-center gap-3 rounded-xl bg-[#f6f3ff] p-3 text-xs font-semibold"><input type="checkbox" name={name} defaultChecked={checked} className="h-4 w-4 accent-[#5b3cc4]"/>{label}</label>; }
function ClearSecret({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) { return <span className="mt-2 flex items-center gap-2 font-normal"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="h-3.5 w-3.5 accent-[#5b3cc4]"/> Remover credencial ao salvar</span>; }
