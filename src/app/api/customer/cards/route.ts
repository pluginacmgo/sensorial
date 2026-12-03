import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

const saveSchema = z.object({ token: z.string().trim().min(1).max(1000), cardholder_name: z.string().trim().min(2).max(120) });
type MercadoPagoCard = { id: string; last_four_digits?: string; first_six_digits?: string; payment_method?: { id?: string; name?: string }; cardholder?: { name?: string }; security_code?: { length?: number } };

async function getCustomerId(userId: string) {
  const service = createServiceClient();
  const { data, error } = await service.from("customer_payment_profiles").select("mercadopago_customer_id").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Aplique a migration de cartões salvos no Supabase.");
  return data?.mercadopago_customer_id ?? null;
}

async function getOrCreateCustomer(user: { id: string; email: string }, name: string, accessToken: string) {
  const service = createServiceClient();
  const current = await getCustomerId(user.id);
  if (current) return current;

  const search = await fetch(`https://api.mercadopago.com/v1/customers/search?email=${encodeURIComponent(user.email)}`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  const found = await search.json().catch(() => null);
  let customerId = search.ok && typeof found?.results?.[0]?.id === "string" ? found.results[0].id as string : "";
  if (!customerId) {
    const names = name.trim().split(/\s+/);
    const created = await fetch("https://api.mercadopago.com/v1/customers", {
      method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "X-Idempotency-Key": randomUUID() },
      body: JSON.stringify({ email: user.email, first_name: names[0], last_name: names.slice(1).join(" ") || names[0] }),
    });
    const payload = await created.json().catch(() => null);
    if (!created.ok || typeof payload?.id !== "string") throw new Error("Não foi possível preparar o cadastro seguro do cartão no Mercado Pago.");
    customerId = payload.id;
  }

  const { error } = await service.from("customer_payment_profiles").insert({ user_id: user.id, mercadopago_customer_id: customerId });
  if (error) {
    const existing = await getCustomerId(user.id);
    if (existing) return existing;
    throw new Error("Não foi possível vincular a conta ao cadastro de pagamento.");
  }
  return customerId;
}

export async function GET() {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta e confirme o e-mail para acessar cartões salvos." }, { status: 401 });
  try {
    const customerId = await getCustomerId(customer.user.id);
    if (!customerId) return NextResponse.json({ cards: [] });
    const { secrets } = await loadIntegrationSettings();
    if (!secrets.mp_access_token) return NextResponse.json({ error: "Pagamento indisponível no momento." }, { status: 503 });
    const response = await fetch(`https://api.mercadopago.com/v1/customers/${encodeURIComponent(customerId)}/cards`, { headers: { Authorization: `Bearer ${secrets.mp_access_token}` }, cache: "no-store" });
    const rows: unknown = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(rows)) return NextResponse.json({ error: "Não foi possível consultar cartões salvos." }, { status: 502 });
    const cards = (rows as MercadoPagoCard[]).filter(card => typeof card.id === "string").map(card => ({ id: card.id, last_four_digits: card.last_four_digits ?? "••••", first_six_digits: card.first_six_digits ?? "", payment_method: { id: card.payment_method?.id ?? "", name: card.payment_method?.name ?? "Cartão" }, cardholder_name: card.cardholder?.name ?? "", security_code_length: card.security_code?.length ?? 3 }));
    return NextResponse.json({ cards });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível listar os cartões." }, { status: 503 }); }
}

export async function POST(request: Request) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta e confirme o e-mail antes de salvar um cartão." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
  const parsed = saveSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Token do cartão inválido." }, { status: 400 });
  try {
    const { secrets } = await loadIntegrationSettings();
    if (!secrets.mp_access_token) return NextResponse.json({ error: "Pagamento indisponível no momento." }, { status: 503 });
    const customerId = await getOrCreateCustomer({ id: customer.user.id, email: customer.user.email! }, parsed.data.cardholder_name, secrets.mp_access_token);
    const response = await fetch(`https://api.mercadopago.com/v1/customers/${encodeURIComponent(customerId)}/cards`, {
      method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${secrets.mp_access_token}`, "Content-Type": "application/json", "X-Idempotency-Key": randomUUID() },
      body: JSON.stringify({ token: parsed.data.token }),
    });
    const card = await response.json().catch(() => null) as MercadoPagoCard | null;
    if (!response.ok || typeof card?.id !== "string") return NextResponse.json({ error: "O Mercado Pago não conseguiu tokenizar o cartão para armazenamento." }, { status: 502 });
    return NextResponse.json({ card: { id: card.id, last_four_digits: card.last_four_digits ?? "••••", first_six_digits: card.first_six_digits ?? "", payment_method: { id: card.payment_method?.id ?? "", name: card.payment_method?.name ?? "Cartão" }, cardholder_name: card.cardholder?.name ?? "", security_code_length: card.security_code?.length ?? 3 } }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar o cartão." }, { status: 503 }); }
}
