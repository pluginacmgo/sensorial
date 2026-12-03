import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(token)) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("orders").select("order_number,payment_status,payment_method,total_cents,pix_discount_cents,shipping_cents").eq("checkout_public_token", token).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  return NextResponse.json(data);
}
