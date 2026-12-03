"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { formatPrice } from "@/data/products";
import { ProductArt } from "@/components/product-art";
import { useCartStore } from "@/stores/cart";
import Link from "next/link";

export function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const items = useCartStore(state => state.items);
  const changeQuantity = useCartStore(state => state.changeQuantity);
  if (!open) return null;
  const count = items.reduce((total, item) => total + item.quantity, 0);
  const subtotal = items.reduce((total, item) => total + item.product.price * item.quantity, 0);

  return <div className="fixed inset-0 z-50"><button className="absolute inset-0 bg-[#172119]/35" aria-label="Fechar sacola" onClick={onClose}/><aside className="absolute bottom-0 right-0 top-0 flex w-full max-w-[440px] flex-col bg-[#fff9ed] shadow-2xl"><div className="flex items-center justify-between border-b border-[#eee3d2] px-6 py-5"><div><p className="display text-xl font-semibold">Sua sacola</p><p className="mt-1 text-xs text-[#767080]">{count} {count === 1 ? "peça escolhida" : "peças escolhidas"}</p></div><button onClick={onClose} aria-label="Fechar" className="grid h-9 w-9 place-items-center rounded-full hover:bg-[#efe7d9]"><X size={19}/></button></div>
    {items.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><div className="grid h-16 w-16 place-items-center rounded-full bg-[#eaede4] text-[#70856a]"><ShoppingBag size={24}/></div><p className="display mt-5 text-xl font-semibold">Sua sacola está leve.</p><p className="mt-2 max-w-[250px] text-sm leading-6 text-[#81867c]">Que tal encontrar algo gostoso de explorar?</p><button onClick={onClose} className="mt-6 rounded-full bg-[#5b3cc4] px-6 py-3 text-sm font-semibold text-white">Explorar peças</button></div> : <><div className="flex-1 overflow-y-auto px-6">{items.map(item => <div key={`${item.product.id}-${item.color}`} className="flex gap-4 border-b border-[#eee3d2] py-5"><ProductArt art={item.product.art} color={item.product.color} className="h-24 w-24 shrink-0 rounded-2xl"/><div className="flex flex-1 flex-col"><div className="flex justify-between"><div><h3 className="text-sm font-semibold">{item.product.name}</h3><p className="mt-1 text-xs text-[#767080]">Cor: {item.color}</p></div><span className="text-sm font-semibold">{formatPrice(item.product.price * item.quantity)}</span></div><div className="mt-auto flex items-center gap-3"><button onClick={() => changeQuantity(item.product.id, item.color, -1)} aria-label="Diminuir quantidade" className="grid h-7 w-7 place-items-center rounded-full border border-[#d9d9ce]"><Minus size={12}/></button><span className="text-xs">{item.quantity}</span><button onClick={() => changeQuantity(item.product.id, item.color, 1)} aria-label="Aumentar quantidade" className="grid h-7 w-7 place-items-center rounded-full border border-[#d9d9ce]"><Plus size={12}/></button></div></div></div>)}</div><div className="border-t border-[#eee3d2] px-6 py-5"><div className="mb-4 flex justify-between text-sm"><span className="text-[#767080]">Subtotal</span><strong>{formatPrice(subtotal)}</strong></div><p className="mb-4 text-[11px] text-[#767080]">Frete calculado na próxima etapa.</p><Link href="/checkout" onClick={onClose} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-semibold text-white transition hover:bg-[#462b9f]">Continuar para o checkout <ArrowRight size={15}/></Link><p className="mt-3 text-center text-[10px] text-[#918c9b]">Pagamento seguro pelo Mercado Pago.</p></div></>}
  </aside></div>;
}
