"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, CreditCard, LoaderCircle, LogOut, Mail, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SavedCard = { id: string; last_four_digits: string; payment_method: { id: string; name: string } };
const field = "mt-2 h-12 w-full rounded-xl border border-[#e4deec] bg-white px-4 text-sm outline-none focus:border-[#5b3cc4]";

export function CustomerAccount({ nextPath }: { nextPath: string }) {
  const [email, setEmail] = useState(""); const [userEmail, setUserEmail] = useState("");
  const [cards, setCards] = useState<SavedCard[]>([]); const [message, setMessage] = useState("");
  const [error, setError] = useState(""); const [pending, setPending] = useState(false);

  async function refreshCards() {
    const response = await fetch("/api/customer/cards", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível carregar os cartões.");
    setCards(data.cards ?? []);
  }

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) { setUserEmail(data.user.email); void refreshCards().catch(err => setError(err.message)); }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextEmail = session?.user.email ?? ""; setUserEmail(nextEmail);
      if (nextEmail) void refreshCards().catch(err => setError(err.message)); else setCards([]);
    });
    const url = new URL(window.location.href);
    if (url.searchParams.get("error") === "link-invalido") setError("O link expirou ou já foi usado. Peça um novo acesso por e-mail.");
    return () => subscription.unsubscribe();
  }, []);

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: authError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo, shouldCreateUser: true } });
      if (authError) throw authError;
      setMessage("Enviamos um link de acesso ao seu e-mail. Abra-o neste navegador para voltar à sua conta.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível enviar o link de acesso."); }
    finally { setPending(false); }
  }

  async function removeCard(card: SavedCard) {
    setPending(true); setError("");
    try {
      const response = await fetch(`/api/customer/cards/${encodeURIComponent(card.id)}`, { method: "DELETE" });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Falha ao remover cartão.");
      setCards(current => current.filter(item => item.id !== card.id)); setMessage("Cartão removido da sua conta.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Não foi possível remover o cartão."); }
    finally { setPending(false); }
  }

  async function signOut() {
    const supabase = createClient(); await supabase.auth.signOut(); setUserEmail(""); setCards([]); setMessage("Você saiu da sua conta.");
  }

  return <div className="mt-8 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
    {userEmail ? <>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-[#817a8d]">Conta verificada</p><p className="mt-1 text-sm font-bold">{userEmail}</p></div><button type="button" onClick={signOut} className="flex items-center gap-2 rounded-full border border-[#e4deec] px-4 py-2 text-xs font-semibold"><LogOut size={14}/> Sair</button></div>
      <div className="mt-7 border-t border-[#eee8f4] pt-5"><h2 className="display text-xl font-bold">Cartões salvos</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">Os dados do cartão ficam no Mercado Pago. A Sensorial só recebe a identificação e os últimos dígitos.</p>
        {cards.length === 0 ? <p className="mt-5 rounded-xl bg-[#f6f3ff] p-4 text-sm text-[#716b80]">Nenhum cartão salvo. No próximo checkout, escolha salvar o cartão para usar em outra compra.</p> : <div className="mt-4 space-y-2">{cards.map(card => <div key={card.id} className="flex items-center gap-3 rounded-xl border border-[#eee8f4] bg-white p-4"><CreditCard size={18} className="text-[#5b3cc4]"/><span className="min-w-0 flex-1 text-sm font-semibold">{card.payment_method.name} ···· {card.last_four_digits}</span><button type="button" disabled={pending} onClick={() => void removeCard(card)} className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-[#a74438] hover:bg-[#fff0ed] disabled:opacity-50"><Trash2 size={14}/> Remover</button></div>)}</div>}
      </div>
    </> : <form onSubmit={sendLink} className="space-y-4"><label className="block text-xs font-semibold">E-mail<input type="email" required autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className={field} placeholder="voce@exemplo.com"/></label><button disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white disabled:opacity-60">{pending ? <LoaderCircle className="animate-spin" size={17}/> : <Mail size={16}/>}Enviar link de acesso</button><p className="text-[11px] leading-5 text-[#817a8d]">Se ainda não tiver conta, criaremos uma ao confirmar o link. Não é necessário definir senha.</p></form>}
    {message && <p role="status" className="mt-4 flex items-center gap-2 rounded-xl bg-[#eff5d4] p-3 text-xs text-[#536512]"><Check size={15}/>{message}</p>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0ed] p-3 text-xs text-[#a74438]">{error}</p>}
  </div>;
}
