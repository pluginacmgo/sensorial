"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Check, Copy, CreditCard, LockKeyhole, LoaderCircle, PackageCheck, QrCode, WalletCards } from "lucide-react";
import { useCartStore } from "@/stores/cart";
import { formatPrice } from "@/data/products";

type CheckoutConfig = { publicKey: string; environment: "test" | "production"; cardEnabled: boolean; pixEnabled: boolean; threeDsEnabled: boolean; maxInstallments: number; pixDiscountEnabled: boolean; pixDiscountPercent: number };
type Quote = { id: string; service_id: string; name: string; price_cents: number; eta_days: number | null };
type Installment = { installments: number; installment_amount: number; total_amount: number; recommended_message?: string; labels?: string[] };
type MPField = { mount: (element: string) => void; unmount: () => void; on: (event: string, callback: (data: { bin?: string }) => void) => void };
type MPClient = { fields: { create: (name: string, options?: object) => MPField; createCardToken: (data: object) => Promise<{ id: string }> }; getPaymentMethods: (data: { bin: string }) => Promise<{ results?: Array<{ id: string; type_id?: string }> }>; getInstallments: (data: { amount: string; bin: string; paymentTypeId: string }) => Promise<Array<{ payer_costs?: Installment[] }>> };
declare global { interface Window { MercadoPago?: new (key: string, options?: object) => MPClient; MP_DEVICE_SESSION_ID?: string } }

type Customer = { name: string; email: string; cpf: string; phone: string; cep: string; street: string; number: string; complement: string; neighborhood: string; city: string; state: string };
const blank: Customer = { name: "", email: "", cpf: "", phone: "", cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" };
const field = "mt-2 w-full rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-sm outline-none transition focus:border-[#5b3cc4]";

export function CheckoutFlow() {
  const items = useCartStore(state => state.items);
  const clearCart = useCartStore(state => state.clear);
  const [config, setConfig] = useState<CheckoutConfig | null>(null);
  const [configError, setConfigError] = useState("");
  const [customer, setCustomer] = useState(blank);
  const [quotes, setQuotes] = useState<Quote[]>([]); const [quoteId, setQuoteId] = useState(""); const [subtotal, setSubtotal] = useState(0);
  const [method, setMethod] = useState<"pix" | "card">("pix"); const [step, setStep] = useState<"address" | "payment" | "done">("address");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [result, setResult] = useState<{ order_number: number; checkout_token: string; payment_status: string; challenge_url?: string | null; pix?: { qr_code?: string; qr_code_base64?: string; ticket_url?: string }; total_cents: number; discount_cents: number; shipping_cents: number } | null>(null);
  const [liveStatus, setLiveStatus] = useState("");
  const [installments, setInstallments] = useState<Installment[]>([]); const [selectedInstallment, setSelectedInstallment] = useState(1);
  const [paymentMethodId, setPaymentMethodId] = useState(""); const [bin, setBin] = useState("");
  const mpRef = useRef<MPClient | null>(null); const fieldsMounted = useRef(false); const cardFields = useRef<MPField[]>([]); const cardholderRef = useRef<HTMLInputElement>(null);

  const cartItems = useMemo(() => items.map(item => ({ slug: item.product.id, quantity: item.quantity, color: item.color })), [items]);
  const selectedQuote = quotes.find(rate => rate.id === quoteId);
  const discount = method === "pix" && config?.pixDiscountEnabled ? Math.round(subtotal * config.pixDiscountPercent / 100) : 0;
  const total = subtotal + (selectedQuote?.price_cents ?? 0) - discount;

  useEffect(() => { fetch("/api/checkout/config", { cache: "no-store" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Pagamentos indisponíveis."); setConfig(data); }).catch(err => setConfigError(err instanceof Error ? err.message : "Pagamentos indisponíveis.")); }, []);

  useEffect(() => {
    if (!config || method !== "card" || step !== "payment" || result) return;
    let canceled = false;
    const initialize = () => {
      if (canceled || !window.MercadoPago) return;
      const mp = new window.MercadoPago(config.publicKey, { locale: "pt-BR" }); mpRef.current = mp;
      if (fieldsMounted.current) return;
      fieldsMounted.current = true;
      const number = mp.fields.create("cardNumber", { placeholder: "0000 0000 0000 0000" });
      const expiration = mp.fields.create("expirationDate", { placeholder: "MM/AA" });
      const security = mp.fields.create("securityCode", { placeholder: "CVV" });
      cardFields.current = [number, expiration, security];
      number.mount("mp-card-number"); expiration.mount("mp-card-expiration"); security.mount("mp-card-security");
      number.on("binChange", async ({ bin: nextBin }) => {
        const value = nextBin ?? ""; setBin(value); setInstallments([]); setPaymentMethodId("");
        if (value.length < 6) return;
        try {
          const methods = await mp.getPaymentMethods({ bin: value }); const id = methods.results?.find(item => item.type_id === "credit_card")?.id ?? methods.results?.[0]?.id;
          if (!id) return; setPaymentMethodId(id);
          const prices = await mp.getInstallments({ amount: (total / 100).toFixed(2), bin: value, paymentTypeId: "credit_card" });
          const options = prices[0]?.payer_costs?.slice(0, config.maxInstallments) ?? []; setInstallments(options); setSelectedInstallment(options[0]?.installments ?? 1);
        } catch { setNotice("Não foi possível consultar as parcelas deste cartão. Confira o número e tente novamente."); }
      });
    };
    if (window.MercadoPago) initialize();
    else {
      let script = document.querySelector<HTMLScriptElement>('script[src="https://sdk.mercadopago.com/js/v2"]');
      if (!script) { script = document.createElement("script"); script.src = "https://sdk.mercadopago.com/js/v2"; script.async = true; document.head.appendChild(script); }
      script.addEventListener("load", initialize);
      if (!document.querySelector('script[src="https://www.mercadopago.com/v2/security.js"]')) { const security = document.createElement("script"); security.src = "https://www.mercadopago.com/v2/security.js"; security.setAttribute("view", "checkout"); document.head.appendChild(security); }
    }
    return () => { canceled = true; cardFields.current.forEach(field => { try { field.unmount(); } catch { /* campo pode já ter saído da tela */ } }); cardFields.current = []; fieldsMounted.current = false; mpRef.current = null; };
  }, [config, method, step, total, result]);

  useEffect(() => {
    if (!result || result.payment_status !== "pending") return;
    const check = async () => {
      try { const response = await fetch(`/api/checkout/status/${result.checkout_token}`, { cache: "no-store" }); if (!response.ok) return; const data = await response.json(); setLiveStatus(data.payment_status); } catch { /* mantém o último estado visível */ }
    };
    void check(); const timer = window.setInterval(check, 5000); return () => window.clearInterval(timer);
  }, [result]);

  async function requestQuotes(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/shipping/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: cartItems, cep: customer.cep }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível calcular o frete.");
      setQuotes(data.quotes); setQuoteId(data.quotes[0]?.id ?? ""); setSubtotal(data.subtotal_cents); setStep("payment");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Falha ao calcular o frete."); }
    finally { setBusy(false); }
  }

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selectedQuote || result) return;
    setBusy(true); setError(""); setNotice("");
    try {
      if (!isValidCpf(customer.cpf)) throw new Error("Informe um CPF válido para continuar.");
      let cardToken = "";
      if (method === "card") {
        if (!mpRef.current || !paymentMethodId || !installments.length) throw new Error("Aguarde os dados do cartão e as parcelas serem identificados.");
        const token = await mpRef.current.fields.createCardToken({ cardholderName: cardholderRef.current?.value ?? customer.name, identificationType: "CPF", identificationNumber: customer.cpf.replace(/\D/g, "") });
        cardToken = token.id;
      }
      const response = await fetch("/api/checkout/payment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        items: cartItems, quote_id: quoteId, method, name: customer.name, email: customer.email, cpf: customer.cpf, phone: customer.phone,
        address: { postal_code: customer.cep, street: customer.street, number: customer.number, complement: customer.complement, neighborhood: customer.neighborhood, city: customer.city, state: customer.state.toUpperCase() },
        ...(method === "card" ? { card_token: cardToken, payment_method_id: paymentMethodId, installments: selectedInstallment } : {}),
        device_id: window.MP_DEVICE_SESSION_ID,
      }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível iniciar o pagamento.");
      if (data.payment_status === "failed" || data.payment_status === "cancelled") { setError("O Mercado Pago recusou ou cancelou a tentativa. Revise os dados e calcule o frete novamente para tentar outra vez."); setQuotes([]); setQuoteId(""); setStep("address"); return; }
      setResult(data); setLiveStatus(data.payment_status); setStep("done"); clearCart();
      if (method === "card") { setNotice(data.payment_status === "paid" ? "Pagamento aprovado." : "Pagamento enviado para análise. Acompanhe a atualização aqui."); }
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível concluir o pagamento."); setQuotes([]); setQuoteId(""); setStep("address"); }
    finally { setBusy(false); }
  }

  if (!items.length && !result) return <Panel><h1 className="display text-3xl font-bold">Sua sacola está vazia.</h1><p className="mt-2 text-sm text-[#817a8d]">Volte à loja para escolher uma peça.</p><a href="/#colecao" className="mt-6 inline-flex rounded-full bg-[#5b3cc4] px-6 py-3 text-sm font-bold text-white">Explorar a loja</a></Panel>;

  return <div className="mx-auto grid max-w-[1120px] gap-7 lg:grid-cols-[1fr_360px]">
    <section className="space-y-6">
      <Panel>
        {step === "address" && <>
          <StepHeading number="01" title="Entrega e contato" description="Informe o CEP para consultar as opções de frete."/>
          {configError && <Notice tone="error">{configError}</Notice>}
          <form onSubmit={requestQuotes} className="mt-6 grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold sm:col-span-2">Nome completo<input required minLength={2} autoComplete="name" value={customer.name} onChange={change(setCustomer, customer, "name")} className={field}/></label>
            <label className="text-xs font-semibold">E-mail<input required type="email" autoComplete="email" value={customer.email} onChange={change(setCustomer, customer, "email")} className={field}/></label>
            <label className="text-xs font-semibold">CPF<input required inputMode="numeric" autoComplete="off" value={customer.cpf} onChange={change(setCustomer, customer, "cpf")} className={field} placeholder="000.000.000-00"/></label>
            <label className="text-xs font-semibold">Telefone<input required inputMode="tel" autoComplete="tel" value={customer.phone} onChange={change(setCustomer, customer, "phone")} className={field}/></label>
            <label className="text-xs font-semibold">CEP<input required inputMode="numeric" autoComplete="postal-code" value={customer.cep} onChange={change(setCustomer, customer, "cep")} className={field} placeholder="00000-000"/></label>
            <label className="text-xs font-semibold sm:col-span-2">Rua<input required autoComplete="address-line1" value={customer.street} onChange={change(setCustomer, customer, "street")} className={field}/></label>
            <label className="text-xs font-semibold">Número<input required autoComplete="off" value={customer.number} onChange={change(setCustomer, customer, "number")} className={field}/></label>
            <label className="text-xs font-semibold">Complemento<input autoComplete="address-line2" value={customer.complement} onChange={change(setCustomer, customer, "complement")} className={field}/></label>
            <label className="text-xs font-semibold">Bairro<input required value={customer.neighborhood} onChange={change(setCustomer, customer, "neighborhood")} className={field}/></label>
            <label className="text-xs font-semibold">Cidade<input required autoComplete="address-level2" value={customer.city} onChange={change(setCustomer, customer, "city")} className={field}/></label>
            <label className="text-xs font-semibold">UF<input required maxLength={2} autoComplete="address-level1" value={customer.state} onChange={change(setCustomer, customer, "state")} className={field}/></label>
            {error && <Notice tone="error">{error}</Notice>}
            <button disabled={busy || Boolean(configError)} className="sm:col-span-2 mt-2 flex h-12 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white disabled:opacity-60">{busy ? <><LoaderCircle className="animate-spin" size={17}/> Consultando frete...</> : <>Calcular frete <PackageCheck size={17}/></>}</button>
          </form>
        </>}
        {step === "payment" && selectedQuote && <>
          <StepHeading number="02" title="Forma de pagamento" description="Escolha Pix ou cartão antes de informar os dados de pagamento."/>
          <div className="mt-5 flex flex-wrap gap-3"><MethodButton active={method === "pix"} onClick={() => { setMethod("pix"); setNotice(""); }} disabled={!config?.pixEnabled}><QrCode size={18}/> Pix</MethodButton><MethodButton active={method === "card"} onClick={() => { setMethod("card"); setNotice(""); }} disabled={!config?.cardEnabled}><CreditCard size={18}/> Cartão</MethodButton></div>
          <div className="mt-5 rounded-2xl bg-[#f6f3ff] p-4"><div className="flex justify-between gap-3 text-xs"><span className="text-[#817a8d]">Frete · {selectedQuote.name}</span><strong>{formatPrice(selectedQuote.price_cents / 100)}</strong></div><p className="mt-2 text-[11px] text-[#817a8d]">Entrega estimada em {selectedQuote.eta_days ? `${selectedQuote.eta_days} dias úteis` : "prazo informado pela transportadora"} · CEP {customer.cep}</p></div>
          <fieldset className="mt-5"><legend className="mb-2 text-xs font-bold">Escolha a modalidade de frete</legend><div className="grid gap-2">{quotes.map(rate => <label key={rate.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-xs transition ${quoteId === rate.id ? "border-[#5b3cc4] bg-[#f6f3ff]" : "border-[#e7e0ee] bg-white"}`}><span className="flex items-center gap-3"><input type="radio" name="shipping-rate" checked={quoteId === rate.id} onChange={() => setQuoteId(rate.id)} className="accent-[#5b3cc4]"/><span><strong className="block">{rate.name}</strong><span className="mt-1 block text-[#817a8d]">{rate.eta_days ? `${rate.eta_days} dias úteis` : "Prazo da transportadora"}</span></span></span><strong className="shrink-0">{formatPrice(rate.price_cents / 100)}</strong></label>)}</div></fieldset>
          {method === "pix" && config?.pixDiscountEnabled && config.pixDiscountPercent > 0 && <p className="mt-4 rounded-xl bg-[#eff5d4] p-3 text-xs font-semibold text-[#536512]">Desconto Pix de {config.pixDiscountPercent}% aplicado aos produtos; o frete não recebe desconto.</p>}
          {method === "card" && <>
            <div className="mt-6 rounded-2xl border border-[#e8e1ef] p-4"><div className="flex items-center gap-2 text-xs font-bold"><CreditCard size={16} className="text-[#5b3cc4]"/> Dados do cartão <LockKeyhole size={13} className="ml-auto text-[#70856a]"/></div>
              <label className="mt-4 block text-xs font-semibold">Nome impresso no cartão<input ref={cardholderRef} defaultValue={customer.name} autoComplete="cc-name" className={field}/></label>
              <p className="mt-4 text-xs font-semibold">Número do cartão</p><div id="mp-card-number" className="mt-2 h-12 rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-sm"/>
              <div className="mt-4 grid grid-cols-2 gap-3"><label className="text-xs font-semibold">Validade<div id="mp-card-expiration" className="mt-2 h-12 rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-sm"/></label><label className="text-xs font-semibold">Código de segurança<div id="mp-card-security" className="mt-2 h-12 rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-sm"/></label></div>
              <div className="mt-4 grid grid-cols-2 gap-3"><p className="text-xs text-[#817a8d]">CPF do comprador<br/><strong className="mt-1 inline-block text-[#514b60]">{customer.cpf}</strong></p><p className="text-xs text-[#817a8d]">Identificação do cartão<br/><strong className="mt-1 inline-block text-[#514b60]">{bin ? `BIN ${bin}` : "Informe o cartão"}</strong></p></div>
            </div>
            {installments.length > 0 && <label className="mt-4 block text-xs font-semibold">Parcelas<select value={selectedInstallment} onChange={event => setSelectedInstallment(Number(event.target.value))} className={field}>{installments.map(option => <option key={option.installments} value={option.installments}>{option.installments}x de {formatPrice(option.installment_amount)} · total {formatPrice(option.total_amount)}{option.recommended_message ? ` · ${option.recommended_message}` : ""}</option>)}</select></label>}
            <p className="mt-3 text-[10px] leading-4 text-[#817a8d]">Os dados do cartão são digitados em campos seguros do Mercado Pago. A loja não recebe nem armazena o número completo, a validade ou o código de segurança.</p>
          </>}
          {notice && <Notice tone="info">{notice}</Notice>}{error && <Notice tone="error">{error}</Notice>}
          <button onClick={() => { setStep("address"); setQuotes([]); setQuoteId(""); }} type="button" className="mt-5 text-xs font-semibold text-[#5b3cc4]">Voltar e alterar endereço</button>
          <form onSubmit={submitPayment}><button disabled={busy || (method === "card" && !installments.length)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white disabled:opacity-60">{busy ? <><LoaderCircle className="animate-spin" size={17}/> Processando...</> : <>Pagar {formatPrice(total / 100)} <LockKeyhole size={15}/></>}</button></form>
        </>}
        {step === "done" && result && <>
          <StepHeading number="03" title={`Pedido #${result.order_number}`} description={result.payment_status === "paid" || liveStatus === "paid" ? "Pagamento confirmado. Obrigado pela compra!" : "Aguardando confirmação do Mercado Pago."}/>
          {method === "pix" && <div className="mt-6 rounded-2xl bg-[#f6f3ff] p-5 text-center"><p className="text-sm font-bold">{result.pix ? "Pague com Pix" : "Confirmando a solicitação Pix"}</p>{result.pix?.qr_code_base64 && <img src={`data:image/png;base64,${result.pix.qr_code_base64}`} alt="QR Code Pix" className="mx-auto mt-4 h-48 w-48 rounded-xl bg-white p-2"/>}{result.pix?.qr_code && <div className="mt-4 flex gap-2"><input readOnly value={result.pix.qr_code} className="min-w-0 flex-1 rounded-xl border border-[#e4deec] bg-white px-3 py-3 text-xs"/><button type="button" onClick={() => { void navigator.clipboard.writeText(result.pix!.qr_code!); setNotice("Código Pix copiado."); }} className="grid h-11 w-11 place-items-center rounded-xl bg-[#5b3cc4] text-white" aria-label="Copiar código Pix"><Copy size={16}/></button></div>}{result.pix?.ticket_url && <a href={result.pix.ticket_url} target="_blank" rel="noreferrer" className="mt-4 inline-flex text-xs font-bold text-[#5b3cc4]">Abrir pagamento Pix</a>}{!result.pix && <p className="mt-2 text-xs leading-5 text-[#817a8d]">Sua solicitação pode ter sido recebida. Aguarde a atualização automática antes de tentar novamente.</p>}</div>}
          {method === "card" && result.challenge_url && <div className="mt-5 overflow-hidden rounded-2xl border border-[#e8e1ef] bg-white"><p className="p-4 text-sm font-bold">Confirme sua identidade com o banco</p><iframe src={result.challenge_url} title="Autenticação segura do cartão" allow="payment" className="h-[560px] w-full border-0"/></div>}
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#eff5d4] p-4 text-sm font-semibold text-[#536512]"><Check size={17}/>{(liveStatus || result.payment_status) === "paid" ? "Pagamento aprovado" : "Status: aguardando pagamento"}</div>
          {notice && <p role="status" className="mt-3 text-xs text-[#5b3cc4]">{notice}</p>}
        </>}
      </Panel>
      {step !== "done" && <Panel><StepHeading number="01" title="Sua sacola" description={`${items.reduce((sum, item) => sum + item.quantity, 0)} itens selecionados.`}/><div className="mt-4 divide-y divide-[#eee8f4]">{items.map(item => <div key={`${item.product.id}-${item.color}`} className="flex justify-between gap-3 py-3 text-sm"><span>{item.product.name} · {item.color} × {item.quantity}</span><strong>{formatPrice(item.product.price * item.quantity)}</strong></div>)}</div></Panel>}
    </section>
    <aside className="h-fit rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 lg:sticky lg:top-24"><h2 className="display text-xl font-bold">Resumo</h2><div className="mt-5 space-y-3 text-sm"><Row label="Produtos" value={subtotal ? formatPrice(subtotal / 100) : "Calculado após validar a sacola"}/><Row label="Frete" value={selectedQuote ? formatPrice(selectedQuote.price_cents / 100) : "A calcular"}/>{discount > 0 && <Row label="Desconto Pix" value={`− ${formatPrice(discount / 100)}`} highlight/>}<div className="flex justify-between border-t border-[#eee8f4] pt-4 text-base"><strong>Total</strong><strong className="text-[#5b3cc4]">{subtotal ? formatPrice(total / 100) : "—"}</strong></div></div><p className="mt-5 flex items-center gap-2 text-[10px] leading-4 text-[#817a8d]"><WalletCards size={14}/> Cartões e Pix processados pelo Mercado Pago.</p></aside>
  </div>;
}

function change(set: (value: (previous: Customer) => Customer) => void, _customer: Customer, key: keyof Customer) { return (event: React.ChangeEvent<HTMLInputElement>) => set(previous => ({ ...previous, [key]: event.target.value })); }
function isValidCpf(value: string) {
  const cpf = value.replace(/\D/g, "");
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (length: number) => { let sum = 0; for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i); const rest = (sum * 10) % 11; return rest === 10 ? 0 : rest; };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}
function Panel({ children }: { children: React.ReactNode }) { return <section className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">{children}</section>; }
function StepHeading({ number, title, description }: { number: string; title: string; description: string }) { return <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#ff7867]">Etapa {number}</p><h2 className="display mt-2 text-2xl font-bold">{title}</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">{description}</p></div>; }
function MethodButton({ children, active, onClick, disabled }: { children: React.ReactNode; active: boolean; onClick: () => void; disabled?: boolean }) { return <button type="button" disabled={disabled} onClick={onClick} className={`flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? "border-[#5b3cc4] bg-[#f1ecff] text-[#5b3cc4]" : "border-[#e4deec] bg-white text-[#514b60] hover:border-[#b5a7d1]"}`}>{children}</button>; }
function Notice({ children, tone }: { children: React.ReactNode; tone: "error" | "info" }) { return <p role={tone === "error" ? "alert" : "status"} className={`mt-4 rounded-xl px-4 py-3 text-xs leading-5 ${tone === "error" ? "bg-[#fff0ed] text-[#a74438]" : "bg-[#f1ecff] text-[#5b3cc4]"}`}>{children}</p>; }
function Row({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) { return <div className={`flex justify-between gap-3 ${highlight ? "font-bold text-[#536512]" : "text-[#817a8d]"}`}><span>{label}</span><strong className={highlight ? "" : "font-semibold text-[#29233e]"}>{value}</strong></div>; }
