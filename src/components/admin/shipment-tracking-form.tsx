"use client";

import { useState, type FormEvent } from "react";
import { Check, LoaderCircle, Truck } from "lucide-react";

export function ShipmentTrackingForm({ orderId, initialCode = "", initialUrl = "", initialProvider = "Correios" }: { orderId: string; initialCode?: string; initialUrl?: string; initialProvider?: string }) {
  const [code, setCode] = useState(initialCode); const [url, setUrl] = useState(initialUrl); const [provider, setProvider] = useState(initialProvider);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/shipment`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tracking_code: code, tracking_url: url, provider }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível salvar o rastreio.");
      setMessage("Rastreio atualizado; o cliente já pode acompanhar o pacote na conta.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Falha ao salvar o rastreio."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={save} className="grid min-w-[290px] gap-2 rounded-xl bg-[#f6f3ff] p-3">
    <label className="text-[10px] font-semibold">Transportadora<input value={provider} onChange={event => setProvider(event.target.value)} required maxLength={50} className="mt-1 h-8 w-full rounded-lg border border-[#e4deec] bg-white px-2 text-xs"/></label>
    <label className="text-[10px] font-semibold">Código de rastreio<input value={code} onChange={event => setCode(event.target.value)} required maxLength={100} className="mt-1 h-8 w-full rounded-lg border border-[#e4deec] bg-white px-2 text-xs"/></label>
    <label className="text-[10px] font-semibold">Link de acompanhamento (HTTPS)<input type="url" value={url} onChange={event => setUrl(event.target.value)} required className="mt-1 h-8 w-full rounded-lg border border-[#e4deec] bg-white px-2 text-xs" placeholder="https://..."/></label>
    <button disabled={busy} className="flex h-9 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-[11px] font-bold text-white disabled:opacity-60">{busy ? <LoaderCircle size={14} className="animate-spin"/> : <Truck size={14}/>}Salvar rastreio</button>
    {message && <p role="status" className="flex items-start gap-1 text-[10px] text-[#536512]"><Check size={13}/>{message}</p>}{error && <p role="alert" className="text-[10px] text-[#a74438]">{error}</p>}
  </form>;
}
