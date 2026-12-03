import { NextResponse } from "next/server";
import { z } from "zod";
import { getTrustedItems, itemFingerprint, subtotalCents } from "@/lib/checkout/catalog";
import { loadIntegrationSettings } from "@/lib/integrations/settings";
import { getMelhorEnvioAccessToken } from "@/lib/integrations/melhor-envio";

const schema = z.object({ items: z.array(z.object({ slug: z.string(), quantity: z.number().int(), color: z.string().max(80).optional() })).min(1).max(50), cep: z.string().regex(/^\d{8}$/) });

function extractRates(value: unknown, depth = 0): unknown[] | null {
  if (depth > 3) return null;
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.id !== undefined && (record.price !== undefined || record.custom_price !== undefined)) return [record];
  for (const key of ["data", "rates", "quotes", "services", "options", "result", "items"]) {
    if (record[key] !== undefined) {
      const rates = extractRates(record[key], depth + 1);
      if (rates) return rates;
    }
  }
  return null;
}

function textField(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const name = (value as Record<string, unknown>).name;
    if (typeof name === "string" && name.trim()) return name.trim();
  }
  return null;
}

function customerServiceName(rate: Record<string, unknown>) {
  const carrier = textField(rate.company) ?? textField(rate.carrier);
  const rawService = textField(rate.name) ?? textField(rate.service);
  const service = rawService && /^(standard|standard delivery)$/i.test(rawService)
    ? "Envio padrão"
    : rawService;
  if (carrier && service && carrier.toLowerCase() !== service.toLowerCase()) return `${carrier} · ${service}`;
  if (carrier || service) return carrier ?? service!;
  return "Entrega";
}

export async function POST(request: Request) {
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Informe os produtos e um CEP válido." }, { status: 400 });
  const cep = parsed.data.cep;
  try {
    const [{ settings, secrets, supabase }, items] = await Promise.all([loadIntegrationSettings(), getTrustedItems(parsed.data.items)]);
    if (!settings.shipping_enabled || !secrets.melhor_access_token || !settings.shipping_origin_cep || !settings.store_support_email) return NextResponse.json({ error: "O frete ainda não está configurado pela loja." }, { status: 503 });
    const accessToken = await getMelhorEnvioAccessToken();
    const base = settings.shipping_environment === "sandbox" ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br";
    const quoteResponse = await fetch(`${base}/api/v2/me/shipment/calculate`, {
      method: "POST", cache: "no-store",
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json", "Content-Type": "application/json", "User-Agent": `Sensorial (${settings.store_support_email})` },
      body: JSON.stringify({
        from: { postal_code: settings.shipping_origin_cep.replace(/\D/g, "") }, to: { postal_code: cep },
        products: items.map(item => ({ id: `${item.sku}-${item.color_name}`, width: item.package_width_cm, height: item.package_height_cm, length: item.package_length_cm, weight: item.weight_grams / 1000, insurance_value: item.price_cents / 100, quantity: item.quantity })),
      }),
    });
    const data: unknown = await quoteResponse.json().catch(() => null);
    if (!quoteResponse.ok) {
      const providerErrors = data && typeof data === "object" && "errors" in data ? (data as { errors?: unknown }).errors : null;
      const rejectedFields = providerErrors && typeof providerErrors === "object" && !Array.isArray(providerErrors)
        ? Object.keys(providerErrors).filter(field => /^[a-zA-Z0-9_.]+$/.test(field)).slice(0, 6)
        : [];
      const providerMessages: string[] = [];
      const collectMessages = (value: unknown) => {
        if (typeof value === "string") providerMessages.push(value);
        else if (Array.isArray(value)) value.forEach(collectMessages);
        else if (value && typeof value === "object") Object.values(value).forEach(collectMessages);
      };
      collectMessages(providerErrors);
      const safeProviderMessage = [...new Set(providerMessages)]
        .map(message => message.replace(/\b\d{5}-\d{3}\b|\b\d{8}\b/g, "CEP informado").replace(/\s+/g, " ").trim().slice(0, 180))
        .filter(Boolean).slice(0, 3).join("; ");
      if (rejectedFields.length) console.error("[shipping.quote] Campos rejeitados pelo Melhor Envio", { status: quoteResponse.status, fields: rejectedFields });
      const error = quoteResponse.status === 401
        ? "O Melhor Envio recusou o token. Confira se o token e o ambiente (Sandbox/Produção) correspondem."
        : quoteResponse.status === 403
          ? "O token do Melhor Envio não tem a permissão shipping-calculate. Reconecte a conta e autorize essa permissão."
          : quoteResponse.status === 422
            ? `O Melhor Envio recusou os dados da cotação${rejectedFields.length ? ` (campos: ${rejectedFields.join(", ")})` : ""}${safeProviderMessage ? `: ${safeProviderMessage}` : ". Confira CEPs, peso e dimensões."}`
            : quoteResponse.status === 429
              ? "O Melhor Envio limitou temporariamente as cotações. Aguarde um pouco e tente novamente."
              : "O Melhor Envio está temporariamente indisponível para cotação.";
      return NextResponse.json({ error }, { status: 502 });
    }
    const rates = extractRates(data);
    if (!rates) {
      const responseKeys = data && typeof data === "object" && !Array.isArray(data) ? Object.keys(data).filter(key => /^[a-zA-Z0-9_]+$/.test(key)).slice(0, 8) : [];
      const message = data && typeof data === "object" && "message" in data && typeof data.message === "string"
        ? data.message.replace(/\b\d{5}-\d{3}\b|\b\d{8}\b/g, "CEP informado").slice(0, 180)
        : "";
      console.error("[shipping.quote] Resposta sem lista de serviços do Melhor Envio", { status: quoteResponse.status, contentType: quoteResponse.headers.get("content-type"), keys: responseKeys });
      const shapeHint = responseKeys.length ? ` Campos recebidos: ${responseKeys.join(", ")}.` : "";
      return NextResponse.json({ error: `${message || "O Melhor Envio respondeu sem uma lista de modalidades de frete."}${shapeHint}` }, { status: 502 });
    }
    const supabaseClient = supabase;
    const fingerprint = itemFingerprint(items, cep);
    const rows = rates.filter((value): value is Record<string, unknown> => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return false;
      const rate = value as Record<string, unknown>;
      return rate.error !== true && rate.has_error !== true && (rate.custom_price !== undefined || rate.price !== undefined) && rate.id !== undefined;
    })
      .map(rate => {
        const rawRange = rate.custom_delivery_range ?? rate.delivery_range;
        const range = rawRange && typeof rawRange === "object" ? rawRange as { min?: number } : null;
        return {
          cart_fingerprint: fingerprint, destination_cep: cep, service_id: String(rate.id), service_name: customerServiceName(rate),
          shipping_cents: Math.round(Number(String(rate.custom_price ?? rate.price).replace(",", ".")) * 100),
          eta_days: Number(rate.custom_delivery_time ?? rate.delivery_time ?? range?.min ?? 0) || null,
          item_snapshot: items.map(({ id, quantity, price_cents, color_name }) => ({ id, quantity, price_cents, color_name })), expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
        };
      }).filter(row => Number.isFinite(row.shipping_cents) && row.shipping_cents >= 0);
    if (!rows.length) return NextResponse.json({ error: "Não encontramos modalidades de frete para esse CEP." }, { status: 404 });
    const { data: saved, error } = await supabaseClient.from("checkout_shipping_quotes").insert(rows).select("id,service_id,service_name,shipping_cents,eta_days");
    if (error || !saved) return NextResponse.json({ error: "Não foi possível guardar a cotação. Tente novamente." }, { status: 500 });
    return NextResponse.json({ subtotal_cents: subtotalCents(items), quotes: saved.map(rate => ({ id: rate.id, service_id: rate.service_id, name: rate.service_name, price_cents: rate.shipping_cents, eta_days: rate.eta_days })) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível cotar o frete." }, { status: 400 });
  }
}
