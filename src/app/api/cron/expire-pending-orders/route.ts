import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  try {
    const { supabase, secrets } = await loadIntegrationSettings();
    if (!secrets.mp_access_token) return NextResponse.json({ processed: 0, reason: "Mercado Pago não configurado." });
    const cutoff = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
    const { data: orders, error } = await supabase.from("orders").select("id,payment_provider_order_id").eq("payment_status", "pending").not("payment_provider_order_id", "is", null).lt("created_at", cutoff).limit(100);
    if (error) throw error;
    let processed = 0;
    for (const order of orders ?? []) {
      if (!order.payment_provider_order_id) continue;
      const endpoint = `https://api.mercadopago.com/v1/orders/${encodeURIComponent(order.payment_provider_order_id)}`;
      const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${secrets.mp_access_token}` }, cache: "no-store" });
      const current = await response.json().catch(() => null);
      if (!response.ok || !current) continue;
      if (current.status === "processed") { await supabase.from("orders").update({ payment_status: "paid" }).eq("id", order.id); processed++; continue; }
      if (current.status === "rejected" || current.status === "cancelled" || current.status === "canceled") {
        await supabase.from("orders").update({ payment_status: current.status === "rejected" ? "failed" : "cancelled" }).eq("id", order.id);
        await supabase.rpc("release_order_stock", { p_order_id: order.id }); processed++; continue;
      }
      if (current.status !== "created" && current.status !== "action_required") continue;
      const cancelled = await fetch(`${endpoint}/cancel`, { method: "POST", headers: { Authorization: `Bearer ${secrets.mp_access_token}`, "Content-Type": "application/json", "X-Idempotency-Key": randomUUID() }, cache: "no-store" });
      const cancelledData = await cancelled.json().catch(() => null);
      if (cancelled.ok && ["cancelled", "canceled"].includes(cancelledData?.status)) {
        await supabase.from("orders").update({ payment_status: "cancelled" }).eq("id", order.id);
        await supabase.rpc("release_order_stock", { p_order_id: order.id }); processed++;
      }
    }
    return NextResponse.json({ processed });
  } catch { return NextResponse.json({ error: "Não foi possível processar pedidos pendentes." }, { status: 503 }); }
}
