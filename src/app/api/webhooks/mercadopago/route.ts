import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

function isValidSignature(signature: string | null, requestId: string | null, dataId: string, secret: string) {
  if (!signature || !requestId) return false;
  const fields = Object.fromEntries(signature.split(",").map(part => part.trim().split("=", 2) as [string, string]));
  if (!fields.ts || !fields.v1) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${fields.ts};`;
  const digest = createHmac("sha256", secret).update(manifest).digest();
  let received: Buffer;
  try { received = Buffer.from(fields.v1, "hex"); } catch { return false; }
  return received.length === digest.length && timingSafeEqual(received, digest);
}

function normalize(status: unknown) {
  if (status === "processed") return "paid";
  if (status === "rejected") return "failed";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  return "pending";
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const dataId = url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "";
  const requestId = request.headers.get("x-request-id");
  let notification: { action?: string; type?: string; data?: { id?: string } } = {};
  try { notification = await request.json(); } catch { /* O ID também pode vir apenas na query string. */ }
  const orderId = dataId || notification.data?.id || "";
  if (!orderId) return NextResponse.json({ error: "Notificação sem identificador." }, { status: 400 });
  if (notification.type && notification.type !== "order" && !notification.action?.startsWith("order.")) return NextResponse.json({ received: true });
  try {
    const { supabase, secrets } = await loadIntegrationSettings();
    if (!secrets.mp_webhook_secret || !isValidSignature(request.headers.get("x-signature"), requestId, orderId, secrets.mp_webhook_secret)) return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
    const eventId = `${orderId}:${requestId ?? ""}:${request.headers.get("x-signature")?.slice(0, 24) ?? ""}`;
    const { error: eventError } = await supabase.from("webhook_events").insert({ provider: "mercadopago", external_event_id: eventId, event_type: notification.action ?? "order.updated", payload: { order_id: orderId }, processing_status: "received" });
    if (eventError && eventError.code !== "23505") return NextResponse.json({ error: "Não foi possível registrar a notificação." }, { status: 500 });
    if (eventError?.code === "23505") return NextResponse.json({ received: true });
    const response = await fetch(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(orderId)}`, { headers: { Authorization: `Bearer ${secrets.mp_access_token}` }, cache: "no-store" });
    const current = await response.json().catch(() => null);
    if (!response.ok || !current?.id || !current?.external_reference) {
      await supabase.from("webhook_events").update({ processing_status: "failed" }).eq("provider", "mercadopago").eq("external_event_id", eventId);
      return NextResponse.json({ error: "Não foi possível confirmar o estado da cobrança." }, { status: 502 });
    }
    const status = normalize(current.status);
    const { error } = await supabase.from("orders").update({ payment_status: status, payment_provider_order_id: current.id }).eq("id", current.external_reference);
    if (error) return NextResponse.json({ error: "Não foi possível atualizar o pedido." }, { status: 500 });
    if (status === "failed" || status === "cancelled") await supabase.rpc("release_order_stock", { p_order_id: current.external_reference });
    await supabase.from("webhook_events").update({ processing_status: "processed", processed_at: new Date().toISOString(), payload: { order_id: orderId, status: current.status, status_detail: current.status_detail } }).eq("provider", "mercadopago").eq("external_event_id", eventId);
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Webhook ainda não configurado no servidor." }, { status: 503 });
  }
}
