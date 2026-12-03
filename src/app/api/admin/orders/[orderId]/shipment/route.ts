import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin";

const schema = z.object({ tracking_code: z.string().trim().min(3).max(100), tracking_url: z.string().trim().url().refine(value => value.startsWith("https://"), "Use um link HTTPS").max(500), provider: z.string().trim().min(2).max(50), service_name: z.string().trim().max(100).optional() });

export async function PUT(request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  const { orderId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Informe código e link https do rastreio." }, { status: 400 });
  const { data: order, error: orderError } = await context.supabase.from("orders").select("id,fulfillment_status").eq("id", orderId).maybeSingle();
  if (orderError || !order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  const { data: shipment } = await context.supabase.from("shipments").select("id").eq("order_id", orderId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const shipmentData = { provider: parsed.data.provider, tracking_code: parsed.data.tracking_code, tracking_url: parsed.data.tracking_url, service_name: parsed.data.service_name ?? null, status: "shipped", updated_at: new Date().toISOString() };
  const write = shipment
    ? await context.supabase.from("shipments").update(shipmentData).eq("id", shipment.id).eq("order_id", orderId)
    : await context.supabase.from("shipments").insert({ order_id: orderId, ...shipmentData });
  if (write.error) return NextResponse.json({ error: "Não foi possível salvar os dados do envio." }, { status: 503 });
  await context.supabase.from("orders").update({ fulfillment_status: "shipped" }).eq("id", orderId);
  return NextResponse.json({ ok: true });
}
