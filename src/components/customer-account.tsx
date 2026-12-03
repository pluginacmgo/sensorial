"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CreditCard, Heart, Home, LoaderCircle, LogOut, Mail, MapPin, Package, Plus, Save, ShoppingBag, Trash2, Truck, UserRound } from "lucide-react";
import { formatPrice, type Product } from "@/data/products";
import { createClient } from "@/lib/supabase/client";
import { useCartStore } from "@/stores/cart";
import { useCustomerPreferences } from "@/stores/customer-preferences";

type Profile = { name: string; email?: string; cpf: string; phone: string; cep: string; street: string; number: string; complement: string; neighborhood: string; city: string; state: string; full_name?: string };
type Address = Omit<Profile, "email" | "cpf" | "full_name"> & { id: string; label: string; is_default: boolean };
type SavedCard = { id: string; last_four_digits: string; payment_method: { id: string; name: string } };
type Order = { id: string; order_number: number; total_cents: number; subtotal_cents: number; shipping_cents: number; pix_discount_cents: number; payment_method: string; payment_status: string; fulfillment_status: string; shipping_service_name?: string; shipping_eta_days?: number; created_at: string; order_items: Array<{ product_name: string; color_name: string; quantity: number; unit_price_cents: number }>; shipments: Array<{ provider: string; tracking_code?: string; tracking_url?: string; status: string }> };
const emptyProfile: Profile = { name: "", cpf: "", phone: "", cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" };
const emptyAddress: Omit<Address, "id"> = { label: "Casa", name: "", phone: "", cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "", is_default: false };
const field = "mt-1 h-11 w-full rounded-xl border border-[#e4deec] bg-white px-3 text-sm outline-none focus:border-[#5b3cc4]";
export type AccountSection = "overview" | "profile" | "addresses" | "orders" | "favorites" | "payments";
const accountSections = [{ label: "Resumo", href: "/conta", section: "overview", Icon: Home }, { label: "Meu perfil", href: "/conta/perfil", section: "profile", Icon: UserRound }, { label: "Endereços", href: "/conta/enderecos", section: "addresses", Icon: MapPin }, { label: "Meus pedidos", href: "/conta/pedidos", section: "orders", Icon: Package }, { label: "Favoritos", href: "/conta/favoritos", section: "favorites", Icon: Heart }, { label: "Pagamentos", href: "/conta/pagamentos", section: "payments", Icon: CreditCard }];

export function CustomerAccount({ nextPath, section }: { nextPath: string; section: AccountSection }) {
  const [email, setEmail] = useState(""); const [userEmail, setUserEmail] = useState("");
  const [cards, setCards] = useState<SavedCard[]>([]); const [orders, setOrders] = useState<Order[]>([]); const [addresses, setAddresses] = useState<Address[]>([]);
  const [profile, setProfile] = useState<Profile>(emptyProfile); const [addressForm, setAddressForm] = useState<Omit<Address, "id">>(emptyAddress); const [editingAddress, setEditingAddress] = useState("");
  const [favoriteProducts, setFavoriteProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const cartCount = useCartStore(state => state.items.reduce((sum, item) => sum + item.quantity, 0));
  const favorites = useCustomerPreferences(state => state.favorites); const setFavorites = useCustomerPreferences(state => state.setFavorites); const toggleFavorite = useCustomerPreferences(state => state.toggleFavorite);

  async function readJson(url: string) { const response = await fetch(url, { cache: "no-store" }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível carregar os dados da conta."); return data; }
  async function refreshAccount() {
    const load = async (url: string) => readJson(url).catch(caught => { setError(caught instanceof Error ? caught.message : "Algumas informações não puderam ser carregadas."); return null; });
    const overview = section === "overview";
    const [profileData, addressData, orderData, cardData, preferenceData] = await Promise.all([
      section === "profile" ? load("/api/customer/profile") : Promise.resolve(null),
      overview || section === "addresses" ? load("/api/customer/addresses") : Promise.resolve(null),
      overview || section === "orders" ? load("/api/customer/orders") : Promise.resolve(null),
      section === "payments" ? load("/api/customer/cards") : Promise.resolve(null),
      overview || section === "favorites" ? load("/api/customer/preferences") : Promise.resolve(null),
    ]);
    const savedProfile = profileData?.profile;
    setProfile({ ...emptyProfile, ...(savedProfile ?? {}), name: savedProfile?.name ?? savedProfile?.full_name ?? "" });
    setAddresses(addressData?.addresses ?? []); setOrders(orderData?.orders ?? []); setCards(cardData?.cards ?? []);
    setFavoriteProducts(preferenceData?.favorites ?? []); setFavorites(preferenceData?.favorite_slugs ?? []);
  }

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) { setUserEmail(data.user.email); void refreshAccount().catch(caught => setError(caught instanceof Error ? caught.message : "Não foi possível carregar sua conta.")); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextEmail = session?.user.email ?? ""; setUserEmail(nextEmail);
      if (nextEmail) void refreshAccount().catch(caught => setError(caught instanceof Error ? caught.message : "Não foi possível carregar sua conta."));
      else { setCards([]); setOrders([]); setAddresses([]); setFavoriteProducts([]); setFavorites([]); }
    });
    const url = new URL(window.location.href);
    if (url.searchParams.get("error") === "link-invalido") setError("O link expirou ou já foi usado. Peça um novo acesso por e-mail.");
    return () => subscription.unsubscribe();
  }, [setFavorites]);

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setMessage("");
    try {
      const supabase = createClient(); const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: authError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo, shouldCreateUser: true } });
      if (authError) throw authError;
      setMessage("Enviamos um link de acesso ao seu e-mail. Abra-o neste navegador para entrar na sua conta.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível enviar o link de acesso."); }
    finally { setPending(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/customer/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível salvar seu perfil.");
      setMessage("Perfil e dados pessoais salvos criptografados.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível salvar seu perfil."); }
    finally { setPending(false); }
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setMessage("");
    try {
      const url = editingAddress ? `/api/customer/addresses/${editingAddress}` : "/api/customer/addresses";
      const response = await fetch(url, { method: editingAddress ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address: addressForm, is_default: addressForm.is_default }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível salvar o endereço.");
      setAddressForm(emptyAddress); setEditingAddress(""); await refreshAccount(); setMessage("Endereço salvo criptografado na sua conta.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível salvar o endereço."); }
    finally { setPending(false); }
  }

  async function removeAddress(addressId: string) {
    setPending(true); setError("");
    try { const response = await fetch(`/api/customer/addresses/${addressId}`, { method: "DELETE" }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Falha ao remover endereço."); await refreshAccount(); setMessage("Endereço removido."); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível remover o endereço."); }
    finally { setPending(false); }
  }

  async function removeCard(card: SavedCard) {
    setPending(true); setError("");
    try { const response = await fetch(`/api/customer/cards/${encodeURIComponent(card.id)}`, { method: "DELETE" }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Falha ao remover cartão."); setCards(current => current.filter(item => item.id !== card.id)); setMessage("Cartão removido do cofre do Mercado Pago."); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível remover o cartão."); }
    finally { setPending(false); }
  }

  async function saveFavorites() {
    setPending(true); setError("");
    try { const response = await fetch("/api/customer/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favorite_slugs: favorites }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || "Não foi possível salvar os favoritos."); setMessage("Seus favoritos foram sincronizados."); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível salvar os favoritos."); }
    finally { setPending(false); }
  }

  async function signOut() {
    const supabase = createClient(); await supabase.auth.signOut(); setUserEmail(""); setCards([]); setOrders([]); setAddresses([]); setMessage("Você saiu da sua conta.");
  }

  return <div className="mt-8">
    <div className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
      {userEmail ? <>
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-[#817a8d]">Conta verificada</p><p className="mt-1 text-sm font-bold">{userEmail}</p></div><button type="button" onClick={signOut} className="flex items-center gap-2 rounded-full border border-[#e4deec] px-4 py-2 text-xs font-semibold"><LogOut size={14}/> Sair</button></div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[210px_minmax(0,1fr)] lg:items-start">
        <aside className="rounded-2xl bg-[#f7f4fb] p-3 sm:p-4 lg:sticky lg:top-6"><p className="px-3 text-[10px] font-bold uppercase tracking-[.15em] text-[#918b9c]">Navegação da conta</p><nav aria-label="Seções da conta" className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:flex lg:flex-col">
          {accountSections.map(({ label, href, section: itemSection, Icon }) => <Link key={href} href={href} aria-current={section === itemSection ? "page" : undefined} className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${section === itemSection ? "bg-white text-[#5b3cc4] shadow-sm" : "text-[#716b80] hover:bg-white hover:text-[#5b3cc4]"}`}><Icon size={15} className="shrink-0"/><span className="truncate">{label}</span></Link>)}
          <Link href="/checkout" className="flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#716b80] transition hover:bg-white hover:text-[#5b3cc4]"><ShoppingBag size={15} className="shrink-0"/><span className="flex-1 truncate">Minha sacola</span><span className="rounded-full bg-white px-2 py-0.5 text-[10px]">{cartCount}</span></Link>
        </nav></aside>
        <div className="min-w-0">
        {section === "overview" && <><div className="mb-5 rounded-2xl bg-[#f6f3ff] p-5"><p className="text-xs text-[#817a8d]">Bem-vinda à sua conta</p><h2 className="display mt-1 text-2xl font-bold">Tudo organizado em um só lugar.</h2><p className="mt-2 text-xs leading-5 text-[#817a8d]">Acompanhe suas compras, mantenha seus endereços atualizados e retome seus produtos favoritos.</p></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Pedidos", orders.length, "/conta/pedidos"], ["Endereços", addresses.length, "/conta/enderecos"], ["Favoritos", favorites.length, "/conta/favoritos"], ["Sacola", cartCount, "/checkout"]].map(([label, count, href]) => <Link key={String(label)} href={String(href)} className="rounded-2xl bg-[#f6f3ff] p-3 transition hover:bg-[#eee8ff] sm:p-4"><span className="text-[10px] uppercase tracking-wide text-[#817a8d]">{label}</span><strong className="mt-1 block text-2xl text-[#5b3cc4]">{count}</strong><span className="mt-1 block text-[10px] font-semibold text-[#817a8d]">Acessar →</span></Link>)}</div>{orders[0] && <article className="mt-5 rounded-2xl border border-[#eee8f4] p-4"><p className="text-[10px] font-bold uppercase tracking-wide text-[#918b9c]">Compra mais recente</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><div><strong className="text-sm">Pedido #{orders[0].order_number}</strong><p className="mt-1 text-xs text-[#817a8d]">{orders[0].fulfillment_status} · {new Date(orders[0].created_at).toLocaleDateString("pt-BR")}</p></div><Link href="/conta/pedidos" className="text-xs font-bold text-[#5b3cc4]">Ver pedidos</Link></div></article>}</>}
        {section === "profile" && <section className="border-t border-[#eee8f4] pt-6"><h2 className="display flex items-center gap-2 text-xl font-bold"><UserRound size={19}/> Meu perfil</h2><p className="mt-1 text-xs text-[#817a8d]">Seus dados de entrega ficam criptografados; o CPF é usado somente para a compra.</p>
          <form onSubmit={saveProfile} className="mt-4 grid gap-3 sm:grid-cols-2">{([["name","Nome completo"],["cpf","CPF"],["phone","Telefone"],["cep","CEP"],["street","Rua"],["number","Número"],["complement","Complemento"],["neighborhood","Bairro"],["city","Cidade"],["state","UF"]] as Array<[keyof Profile,string]>).map(([key,label]) => <label key={key} className="text-[11px] font-semibold">{label}<input required={key === "name" || key === "phone"} value={profile[key] ?? ""} onChange={event => setProfile(current => ({ ...current, [key]: event.target.value }))} maxLength={key === "cpf" ? 18 : 160} className={field}/></label>)}<button disabled={pending} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-xs font-bold text-white disabled:opacity-60 sm:col-span-2"><Save size={15}/> Salvar perfil</button></form>
        </section>}
        {section === "addresses" && <section className="border-t border-[#eee8f4] pt-6"><h2 className="display flex items-center gap-2 text-xl font-bold"><MapPin size={19}/> Meus endereços</h2><p className="mt-1 text-xs text-[#817a8d]">Gerencie seus locais de entrega e escolha um endereço principal.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{addresses.map(address => <article key={address.id} className="rounded-2xl border border-[#eee8f4] p-4"><div className="flex items-center justify-between gap-2"><strong className="text-sm">{address.label}</strong>{address.is_default && <span className="rounded-full bg-[#eff5d4] px-2 py-1 text-[9px] font-bold text-[#536512]">Principal</span>}</div><p className="mt-2 text-xs leading-5 text-[#817a8d]">{address.street}, {address.number}{address.complement ? ` · ${address.complement}` : ""}<br/>{address.neighborhood} · {address.city}/{address.state} · {address.cep}</p><div className="mt-3 flex gap-3"><button type="button" onClick={() => { setEditingAddress(address.id); setAddressForm({ ...address }); }} className="text-[11px] font-bold text-[#5b3cc4]">Editar</button><button type="button" disabled={pending} onClick={() => void removeAddress(address.id)} className="text-[11px] font-bold text-[#a74438]">Remover</button></div></article>)}</div>
          <form onSubmit={saveAddress} className="mt-4 grid gap-3 rounded-2xl bg-[#f6f3ff] p-4 sm:grid-cols-2"><h3 className="text-sm font-bold sm:col-span-2">{editingAddress ? "Editar endereço" : "Adicionar endereço"}</h3>{([["label","Identificação (Casa, Trabalho…)"],["name","Nome de quem recebe"],["phone","Telefone"],["cep","CEP"],["street","Rua"],["number","Número"],["complement","Complemento"],["neighborhood","Bairro"],["city","Cidade"],["state","UF"]] as Array<[keyof Omit<Address,"id"|"is_default">,string]>).map(([key,label]) => <label key={key} className="text-[11px] font-semibold">{label}<input required={key !== "complement"} value={addressForm[key] ?? ""} onChange={event => setAddressForm(current => ({ ...current, [key]: event.target.value }))} className={field}/></label>)}<label className="flex items-center gap-2 text-xs sm:col-span-2"><input type="checkbox" checked={addressForm.is_default} onChange={event => setAddressForm(current => ({ ...current, is_default: event.target.checked }))}/> Definir como endereço principal</label><button disabled={pending} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-xs font-bold text-white disabled:opacity-60 sm:col-span-2"><Plus size={15}/> Salvar endereço</button>{editingAddress && <button type="button" onClick={() => { setEditingAddress(""); setAddressForm(emptyAddress); }} className="text-xs text-[#817a8d] sm:col-span-2">Cancelar edição</button>}</form>
        </section>}
        {section === "orders" && <section className="border-t border-[#eee8f4] pt-6"><h2 className="display flex items-center gap-2 text-xl font-bold"><Package size={19}/> Meus pedidos</h2>{orders.length === 0 ? <p className="mt-4 rounded-xl bg-[#f6f3ff] p-4 text-xs text-[#817a8d]">Seus pedidos aparecerão aqui depois que você comprar usando este e-mail verificado.</p> : <div className="mt-4 space-y-3">{orders.map(order => { const shipment = order.shipments?.[0]; return <article key={order.id} className="rounded-2xl border border-[#eee8f4] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><strong className="text-sm">Pedido #{order.order_number}</strong><p className="mt-1 text-[10px] text-[#817a8d]">{new Date(order.created_at).toLocaleDateString("pt-BR")} · {order.payment_method === "pix" ? "Pix" : "Cartão"} · {order.payment_status}</p></div><strong className="text-sm text-[#5b3cc4]">{formatPrice(order.total_cents / 100)}</strong></div><div className="mt-3 space-y-1 border-t border-[#eee8f4] pt-3">{order.order_items?.map((item,index) => <p key={`${item.product_name}-${index}`} className="text-xs text-[#625c70]">{item.quantity} × {item.product_name} · {item.color_name}</p>)}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f6f3ff] p-3"><span className="text-xs"><strong>Entrega:</strong> {order.fulfillment_status}{order.shipping_service_name ? ` · ${order.shipping_service_name}` : ""}</span>{shipment?.tracking_url ? <a href={shipment.tracking_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#5b3cc4]"><Truck size={14}/> Rastrear pacote</a> : <span className="text-[10px] text-[#817a8d]">Código de rastreio será disponibilizado quando o pedido for enviado.</span>}</div>{shipment?.tracking_code && <p className="mt-2 text-[10px] text-[#817a8d]">{shipment.provider}: <strong className="text-[#514b60]">{shipment.tracking_code}</strong></p>}</article>; })}</div>}</section>}
        {section === "favorites" && <section className="border-t border-[#eee8f4] pt-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="display flex items-center gap-2 text-xl font-bold"><Heart size={19}/> Meus favoritos</h2><p className="mt-1 text-xs text-[#817a8d]">Sua lista é sincronizada entre seus dispositivos quando entrar na conta.</p></div><button type="button" disabled={pending} onClick={() => void saveFavorites()} className="rounded-full border border-[#e4deec] px-4 py-2 text-[11px] font-bold">Salvar lista</button></div>{favoriteProducts.length === 0 ? <p className="mt-4 rounded-xl bg-[#f6f3ff] p-4 text-xs text-[#817a8d]">Toque no coração dos produtos para guardá-los aqui.</p> : <div className="mt-4 flex flex-wrap gap-2">{favoriteProducts.map(product => <div key={product.id} className="flex items-center gap-2 rounded-full bg-[#f6f3ff] px-3 py-2"><Link href={`/produto/${product.id}`} className="text-xs font-semibold text-[#5b3cc4]">{product.name}</Link><button type="button" aria-label={`Remover ${product.name} dos favoritos`} onClick={() => { toggleFavorite(product.id); setFavoriteProducts(current => current.filter(item => item.id !== product.id)); }} className="text-[#a74438]">×</button></div>)}</div>}</section>}
        {section === "payments" && <section className="border-t border-[#eee8f4] pt-6"><h2 className="display flex items-center gap-2 text-xl font-bold"><CreditCard size={19}/> Meios de pagamento</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">Cartões tokenizados ficam no cofre do Mercado Pago. A loja não guarda número, validade nem código de segurança.</p>{cards.length === 0 ? <p className="mt-4 rounded-xl bg-[#f6f3ff] p-4 text-xs text-[#817a8d]">Nenhum cartão salvo. No checkout, escolha salvar um cartão para próximas compras.</p> : <div className="mt-4 space-y-2">{cards.map(card => <div key={card.id} className="flex items-center gap-3 rounded-xl border border-[#eee8f4] bg-white p-4"><CreditCard size={18} className="text-[#5b3cc4]"/><span className="min-w-0 flex-1 text-sm font-semibold">{card.payment_method.name} ···· {card.last_four_digits}</span><button type="button" disabled={pending} onClick={() => void removeCard(card)} className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#a74438] hover:bg-[#fff0ed] disabled:opacity-50"><Trash2 size={14}/> Remover</button></div>)}</div>}</section>}
        </div></div>
      </> : <form onSubmit={sendLink} className="space-y-4"><label className="block text-xs font-semibold">E-mail<input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className={field} placeholder="voce@exemplo.com"/></label><button disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white disabled:opacity-60">{pending ? <LoaderCircle className="animate-spin" size={17}/> : <Mail size={16}/>}Enviar link de acesso</button><p className="text-[11px] leading-5 text-[#817a8d]">Se ainda não tiver conta, criaremos uma ao confirmar o link. Não é necessário definir senha.</p></form>}
      {message && <p role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-[#eff5d4] p-3 text-xs text-[#536512]"><Check size={15}/>{message}</p>}{error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0ed] p-3 text-xs text-[#a74438]">{error}</p>}
    </div>
  </div>;
}
