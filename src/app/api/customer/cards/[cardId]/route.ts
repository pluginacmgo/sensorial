import { NextRequest, NextResponse } from "next/server";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ cardId: string }> }) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Acesso à conta necessário." }, { status: 401 });
  const { cardId } = await params;
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(cardId)) return NextResponse.json({ error: "Cartão inválido." }, { status: 400 });
  try {
    const service = createServiceClient();
    const { data: profile, error } = await service.from("customer_payment_profiles").select("mercadopago_customer_id").eq("user_id", customer.user.id).maybeSingle();
    if (error || !profile) return NextResponse.json({ error: "Cartão não encontrado nesta conta." }, { status: 404 });
    const { secrets } = await loadIntegrationSettings();
    if (!secrets.mp_access_token) return NextResponse.json({ error: "Pagamento indisponível no momento." }, { status: 503 });
    const response = await fetch(`https://api.mercadopago.com/v1/customers/${encodeURIComponent(profile.mercadopago_customer_id)}/cards/${encodeURIComponent(cardId)}`, { method: "DELETE", headers: { Authorization: `Bearer ${secrets.mp_access_token}` }, cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: "O Mercado Pago não conseguiu remover este cartão." }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Não foi possível remover o cartão." }, { status: 503 }); }
}
