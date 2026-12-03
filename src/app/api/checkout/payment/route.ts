import { NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import { getTrustedItems, itemFingerprint, subtotalCents, type RequestedItem } from "@/lib/checkout/catalog";
import { loadIntegrationSettings } from "@/lib/integrations/settings";
import { getVerifiedCustomer } from "@/lib/supabase/customer";

const addressSchema = z.object({ postal_code: z.string().max(9), street: z.string().trim().min(2).max(160), number: z.string().trim().min(1).max(30), complement: z.string().trim().max(100).optional(), neighborhood: z.string().trim().min(2).max(100), city: z.string().trim().min(2).max(100), state: z.string().trim().length(2) });
const schema = z.object({
  items: z.array(z.object({ slug: z.string(), quantity: z.number().int(), color: z.string().max(80).optional() })).min(1).max(50), quote_id: z.string().uuid(),
  method: z.enum(["pix", "card"]), name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(200),
  cpf: z.string().regex(/^[\d.\-/ ]{11,18}$/), phone: z.string().trim().max(30).optional(),
  card_token: z.string().max(500).optional(), payment_method_id: z.string().regex(/^[a-z0-9_-]{1,60}$/i).optional(), installments: z.number().int().min(1).max(12).optional(),
  address: addressSchema, billing_address: addressSchema.optional(),
  device_id: z.string().trim().min(1).max(1024).optional(), saved_card: z.boolean().optional(),
});

function decimal(cents: number) { return (cents / 100).toFixed(2); }
function mercadoPagoItems(items: Awaited<ReturnType<typeof getTrustedItems>>, shippingCents: number, discountCents: number, shippingName: string) {
  const subtotalCents = items.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
  const allocations = items.map(item => ({ cents: Math.floor(discountCents * item.price_cents * item.quantity / subtotalCents), remainder: (discountCents * item.price_cents * item.quantity) % subtotalCents }));
  let remainingDiscount = discountCents - allocations.reduce((sum, allocation) => sum + allocation.cents, 0);
  const remainderOrder = allocations.map((allocation, index) => ({ index, remainder: allocation.remainder })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let index = 0; index < remainingDiscount; index++) allocations[remainderOrder[index].index].cents++;

  const result: Array<{ title: string; quantity: number; unit_price: string; external_code: string }> = [];
  items.forEach((item, index) => {
    const lineTotal = item.price_cents * item.quantity - allocations[index].cents;
    const baseUnitPrice = Math.floor(lineTotal / item.quantity);
    const higherPriceUnits = lineTotal % item.quantity;
    const regularPriceUnits = item.quantity - higherPriceUnits;
    const title = `${item.name} — ${item.color_name}${item.quantity > 1 ? ` (${item.quantity} un.)` : ""}`;
    if (regularPriceUnits > 0) result.push({ title, quantity: regularPriceUnits, unit_price: decimal(baseUnitPrice), external_code: item.sku });
    if (higherPriceUnits > 0) result.push({ title, quantity: higherPriceUnits, unit_price: decimal(baseUnitPrice + 1), external_code: item.sku });
  });
  if (shippingCents > 0) result.push({ title: `Frete — ${shippingName}`, quantity: 1, unit_price: decimal(shippingCents), external_code: "SHIPPING" });
  return result;
}
function formatPostalCode(value: string) { const digits = value.replace(/\D/g, ""); return digits.length === 8 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits; }
function mercadoPagoAddress(address: z.infer<typeof addressSchema>) {
  const complement = address.complement?.trim();
  return { zip_code: formatPostalCode(address.postal_code), street_name: address.street, street_number: address.number, neighborhood: address.neighborhood, city: address.city, state: address.state.toUpperCase(), ...(complement ? { complement } : {}) };
}
function paymentStatus(status: unknown) {
  if (status === "processed") return "paid";
  if (status === "rejected") return "failed";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  return "pending";
}
function validCpf(value: string) {
  if (value.length !== 11 || /^(\d)\1{10}$/.test(value)) return false;
  const digit = (length: number) => { let sum = 0; for (let i = 0; i < length; i++) sum += Number(value[i]) * (length + 1 - i); const rest = (sum * 10) % 11; return rest === 10 ? 0 : rest; };
  return digit(9) === Number(value[9]) && digit(10) === Number(value[10]);
}
function providerText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return undefined;
}
function redactProviderText(value: string, privateValues: string[]) {
  let safe = value;
  for (const privateValue of [...privateValues].filter(value => value.length >= 4).sort((a, b) => b.length - a.length)) safe = safe.replaceAll(privateValue, "[redacted]");
  return safe.replace(/\b\d{5}-\d{3}\b|\b\d{8}\b/g, "[CEP]").slice(0, 180);
}
function summarizeProviderIssues(value: unknown, redact: (text: string) => string, path = "", depth = 0, result: Array<{ code?: string; field?: string; message?: string }> = []) {
  if (result.length >= 8 || depth > 4 || value == null) return result;
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) summarizeProviderIssues(item, redact, path ? `${path}[${index}]` : `[${index}]`, depth + 1, result);
    return result;
  }
  if (typeof value === "string") {
    if (path) result.push({ field: redact(path), message: redact(value) });
    return result;
  }
  if (typeof value !== "object") return result;
  const record = value as Record<string, unknown>;
  const data = record.data && typeof record.data === "object" && !Array.isArray(record.data) ? record.data as Record<string, unknown> : null;
  const code = providerText(record.code) ?? providerText(record.error_code) ?? providerText(record.type);
  const field = providerText(record.field) ?? providerText(record.path) ?? providerText(record.property) ?? providerText(data?.path) ?? (path || undefined);
  const message = providerText(record.message) ?? providerText(record.description) ?? providerText(record.detail) ?? providerText(record.reason);
  if (code || field || message) result.push({ code: code ? redact(code) : undefined, field: field ? redact(field) : undefined, message: message ? redact(message) : undefined });
  for (const key of ["errors", "causes", "cause", "details", "violations"]) {
    if (record[key] !== undefined) summarizeProviderIssues(record[key], redact, key, depth + 1, result);
  }
  if (!code && !field && !message) {
    for (const [key, item] of Object.entries(record)) summarizeProviderIssues(item, redact, path ? `${path}.${key}` : key, depth + 1, result);
  }
  return result;
}

export async function POST(request: Request) {
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados do checkout inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map(issue => issue.path.join(".")).filter(Boolean))];
    return NextResponse.json({ error: "Preencha os dados de entrega e pagamento corretamente.", fields }, { status: 400 });
  }
  const values = parsed.data; const cpf = values.cpf.replace(/\D/g, ""); const cep = values.address.postal_code.replace(/\D/g, "");
  const billingAddress = values.billing_address ?? values.address;
  const billingCep = billingAddress.postal_code.replace(/\D/g, "");
  if (!validCpf(cpf) || cep.length !== 8 || billingCep.length !== 8) return NextResponse.json({ error: "Confira o CPF e os CEPs de entrega e cobrança informados." }, { status: 400 });
  const phoneDigits = values.phone?.replace(/\D/g, "") ?? "";
  if (phoneDigits && phoneDigits.length !== 10 && phoneDigits.length !== 11) return NextResponse.json({ error: "Confira o telefone com DDD informado." }, { status: 400 });
  if (values.method === "card" && (!values.card_token || !values.payment_method_id || !values.installments)) return NextResponse.json({ error: "Informe os dados do cartão no formulário seguro." }, { status: 400 });

  try {
    const { settings, secrets, supabase } = await loadIntegrationSettings();
    if (!settings.enabled || !secrets.mp_access_token || !settings.mp_public_key) return NextResponse.json({ error: "O pagamento ainda não está configurado pela loja." }, { status: 503 });
    if ((values.method === "pix" && !settings.pix_enabled) || (values.method === "card" && !settings.card_enabled)) return NextResponse.json({ error: "Essa forma de pagamento está temporariamente indisponível." }, { status: 400 });
    if (!settings.shipping_enabled) return NextResponse.json({ error: "A cotação de frete está temporariamente indisponível." }, { status: 503 });
    const signedInCustomer = await getVerifiedCustomer();
    const customerId = signedInCustomer?.user.email?.toLowerCase() === values.email.toLowerCase() ? signedInCustomer.user.id : null;
    let mercadopagoCustomerId: string | undefined;
    if (values.saved_card) {
      if (!signedInCustomer || signedInCustomer.user.email?.toLowerCase() !== values.email.toLowerCase()) return NextResponse.json({ error: "Entre na conta verificada usada para salvar este cartão." }, { status: 401 });
      const { data: paymentProfile, error: paymentProfileError } = await supabase.from("customer_payment_profiles").select("mercadopago_customer_id").eq("user_id", signedInCustomer.user.id).maybeSingle();
      if (paymentProfileError || !paymentProfile) return NextResponse.json({ error: "Não foi possível validar o cartão salvo nesta conta." }, { status: 403 });
      mercadopagoCustomerId = paymentProfile.mercadopago_customer_id;
    }
    const items = await getTrustedItems(values.items as RequestedItem[]);
    const fingerprint = itemFingerprint(items, cep);
    const { data: quote, error: quoteReadError } = await supabase.from("checkout_shipping_quotes").select("*").eq("id", values.quote_id).eq("cart_fingerprint", fingerprint).eq("destination_cep", cep).gt("expires_at", new Date().toISOString()).is("used_at", null).maybeSingle();
    if (quoteReadError || !quote) return NextResponse.json({ error: "A cotação de frete expirou. Calcule o frete novamente." }, { status: 409 });
    const claimedAt = new Date().toISOString();
    const { data: claimed } = await supabase.from("checkout_shipping_quotes").update({ used_at: claimedAt }).eq("id", quote.id).is("used_at", null).select("id").maybeSingle();
    if (!claimed) return NextResponse.json({ error: "Esta cotação já foi usada. Calcule o frete novamente." }, { status: 409 });

    const subtotal = subtotalCents(items);
    const discount = values.method === "pix" && settings.pix_discount_enabled ? Math.round(subtotal * settings.pix_discount_percent / 100) : 0;
    const total = subtotal + quote.shipping_cents - discount;
    if (total <= 0) return NextResponse.json({ error: "O total do pedido precisa ser maior que zero." }, { status: 400 });
    const idempotency = randomUUID();
    const { data: order, error: orderError } = await supabase.from("orders").insert({
      customer_id: customerId, customer_email: values.email, subtotal_cents: subtotal, shipping_cents: quote.shipping_cents, pix_discount_cents: discount, total_cents: total,
      payment_status: "pending", fulfillment_status: "unfulfilled", payment_method: values.method, shipping_service_id: quote.service_id,
      shipping_service_name: quote.service_name, shipping_eta_days: quote.eta_days, shipping_destination_cep: cep,
      shipping_address: { name: values.name, phone: values.phone ?? "", ...values.address, postal_code: cep, billing_address: { ...billingAddress, postal_code: billingCep } }, idempotency_key: idempotency,
    }).select("id,order_number,checkout_public_token").single();
    if (orderError || !order) return NextResponse.json({ error: "Não foi possível registrar o pedido." }, { status: 500 });
    const lineItems = items.map(item => ({ order_id: order.id, product_id: item.id, sku: item.sku, product_name: item.name, color_name: item.color_name, quantity: item.quantity, unit_price_cents: item.price_cents }));
    const { error: linesError } = await supabase.from("order_items").insert(lineItems);
    if (linesError) { await supabase.from("orders").delete().eq("id", order.id); return NextResponse.json({ error: "Não foi possível registrar os itens do pedido." }, { status: 500 }); }
    const { error: reserveError } = await supabase.rpc("reserve_order_stock", { p_order_id: order.id });
    if (reserveError) { await supabase.from("orders").delete().eq("id", order.id); return NextResponse.json({ error: "O estoque mudou enquanto você finalizava. Volte à loja e atualize sua sacola." }, { status: 409 }); }

    const amount = decimal(total);
    const paymentMethod = values.method === "pix"
      ? { id: "pix", type: "bank_transfer" }
      : { id: values.payment_method_id, type: "credit_card", token: values.card_token, installments: Math.min(values.installments ?? 1, settings.max_installments) };
    const paymentBody = {
      type: "online", total_amount: amount, external_reference: order.id, processing_mode: "automatic",
      items: mercadoPagoItems(items, quote.shipping_cents, discount, quote.service_name),
      payer: {
        ...(mercadopagoCustomerId ? { customer_id: mercadopagoCustomerId } : {}),
        entity_type: "individual", email: values.email, first_name: values.name.split(/\s+/)[0], last_name: values.name.split(/\s+/).slice(1).join(" ") || values.name,
        identification: { type: "CPF", number: cpf }, phone: phoneDigits ? { area_code: phoneDigits.slice(0, 2), number: `${phoneDigits.slice(2, -4)}-${phoneDigits.slice(-4)}` } : undefined,
        address: mercadoPagoAddress(billingAddress),
      },
      shipment: { address: mercadoPagoAddress(values.address) },
      transactions: { payments: [{ amount, payment_method: paymentMethod }] },
      config: { location: { state_id: `BR-${billingAddress.state.toUpperCase()}` }, ...(values.method === "card" && settings.three_ds_enabled ? { online: { transaction_security: { validation: "on_fraud_risk", liability_shift: "required" } } } : {}) },
    };
    let mpResponse: Response;
    try {
      mpResponse = await fetch("https://api.mercadopago.com/v1/orders", {
        method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${secrets.mp_access_token}`, "Content-Type": "application/json", "X-Idempotency-Key": idempotency, ...(values.device_id ? { "X-meli-session-id": values.device_id } : {}) }, body: JSON.stringify(paymentBody),
      });
    } catch {
      // O pedido pode ter sido aceito antes de a conexão cair. Mantenha-o pendente
      // e reservado para evitar cobrança duplicada ou reposição prematura do estoque.
      return NextResponse.json({ order_number: order.order_number, checkout_token: order.checkout_public_token, payment_status: "pending", payment_id: null, challenge_url: null, pix: null, total_cents: total, discount_cents: discount, shipping_cents: quote.shipping_cents }, { status: 202 });
    }
    const mpData = await mpResponse.json().catch(() => null);
    if (!mpResponse.ok || !mpData?.id) {
      const failure = mpData && typeof mpData === "object" && !Array.isArray(mpData) ? mpData as Record<string, unknown> : {};
      const privateValues = [values.email, cpf, phoneDigits, values.name, values.phone, values.address.postal_code, values.address.street, values.address.number, values.address.neighborhood, values.address.city, billingAddress.postal_code, billingAddress.street, billingAddress.number, billingAddress.neighborhood, billingAddress.city].filter((value): value is string => typeof value === "string");
      const redact = (text: string) => redactProviderText(text, privateValues);
      const rawIssues = summarizeProviderIssues(failure, redact);
      if (!rawIssues.length && Array.isArray(mpData)) summarizeProviderIssues(mpData, redact, "errors", 0, rawIssues);
      const issues = [...new Map(rawIssues.map(issue => [JSON.stringify(issue), issue])).values()];
      const nestedError = failure.error && typeof failure.error === "object" && !Array.isArray(failure.error) ? failure.error as Record<string, unknown> : null;
      const providerError = providerText(failure.error) ?? providerText(failure.code) ?? providerText(nestedError?.code) ?? issues.find(issue => issue.code)?.code;
      const rawProviderMessage = providerText(failure.message) ?? providerText(failure.error_description) ?? issues.find(issue => issue.message)?.message;
      const providerMessage = rawProviderMessage ? redact(rawProviderMessage) : undefined;
      const diagnostic = {
        provider: "mercado_pago",
        environment: settings.environment,
        http_status: mpResponse.status,
        error: providerError ? redact(providerError) : undefined,
        message: providerMessage,
        causes: issues,
        response_shape: mpData === null ? "unparseable_or_empty" : Array.isArray(mpData) ? "array" : typeof mpData,
        response_keys: Array.isArray(mpData) ? ["array"] : Object.keys(failure).slice(0, 12),
        request_id: mpResponse.headers.get("x-request-id") ?? undefined,
      };
      console.error(JSON.stringify({ event: "checkout.payment.provider_rejected", ...diagnostic }));
      const policyBlocked = mpResponse.status === 403 && (
        providerError === "PA_UNAUTHORIZED_RESULT_FROM_POLICIES" ||
        (providerMessage !== undefined && /at least one policy returned unauthorized/i.test(providerMessage))
      );
      await supabase.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
      await supabase.rpc("release_order_stock", { p_order_id: order.id });
      const errorMessage = policyBlocked
        ? "O pagamento está temporariamente indisponível nesta loja. Tente novamente mais tarde."
        : "O Mercado Pago não aceitou iniciar o pagamento. Confira os dados ou tente novamente.";
      const statusCode = policyBlocked ? 503 : 502;
      return NextResponse.json({ error: errorMessage, ...(settings.environment === "test" ? { diagnostic } : {}) }, { status: statusCode });
    }
    const status = paymentStatus(mpData.status);
    await supabase.from("orders").update({ payment_provider_order_id: mpData.id, payment_status: status }).eq("id", order.id);
    if (status === "failed" || status === "cancelled") await supabase.rpc("release_order_stock", { p_order_id: order.id });
    const transaction = mpData.transactions?.payments?.[0]; const methodData = transaction?.payment_method ?? {};
    return NextResponse.json({
      order_number: order.order_number, checkout_token: order.checkout_public_token, payment_status: status,
      payment_id: transaction?.id ?? null,
      challenge_url: methodData.transaction_security?.url ?? null,
      pix: values.method === "pix" ? { qr_code: methodData.qr_code ?? null, qr_code_base64: methodData.qr_code_base64 ?? null, ticket_url: methodData.ticket_url ?? null } : null,
      total_cents: total, discount_cents: discount, shipping_cents: quote.shipping_cents,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível concluir o checkout." }, { status: 400 });
  }
}
