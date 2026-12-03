import { NextResponse } from "next/server";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET() {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  const service = createServiceClient();
  const { data, error } = await service.from("orders")
    .select("id,order_number,subtotal_cents,shipping_cents,pix_discount_cents,total_cents,payment_method,payment_status,fulfillment_status,shipping_service_name,shipping_eta_days,shipping_address,created_at,order_items(product_name,sku,color_name,quantity,unit_price_cents),shipments(id,provider,service_name,tracking_code,tracking_url,status,updated_at)")
    .eq("customer_id", customer.user.id).order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Não foi possível carregar seus pedidos." }, { status: 503 });
  return NextResponse.json({ orders: data ?? [] });
}
