"use client";

import { useState } from "react";
import { Menu, ShoppingBag, UserRound } from "lucide-react";
import { HeaderSearch } from "@/components/header-search";
import { CartDrawer } from "@/components/cart-drawer";
import { useCartStore } from "@/stores/cart";

export function StorefrontHeader() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const count = useCartStore(state => state.items.reduce((total, item) => total + item.quantity, 0));
  const [cartOpen, setCartOpen] = useState(false);

  return <>
    <header className="sticky top-0 z-30 border-b border-[#eee3d2] bg-[#fff9ed]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-[1320px] items-center justify-between px-5 sm:px-9">
        <button className="md:hidden" aria-label="Abrir menu" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={21}/></button>
        <a href="#inicio" className="display text-[25px] font-extrabold tracking-[-.075em]">sensorial<span className="text-[#ff7867]">.</span></a>
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#50594f] lg:flex"><a href="#colecao" className="hover:text-[#5b3cc4]">Loja</a><a href="#sobre" className="hover:text-[#5b3cc4]">Nossa ideia</a><a href="#feito" className="hover:text-[#5b3cc4]">Feito em 3D</a></nav>
        <div className="mx-3 min-w-0 flex-1 lg:mx-6 lg:max-w-[390px]"><HeaderSearch /></div>
        <a href="/conta" aria-label="Minha conta" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#5b3cc4] transition hover:bg-[#f1ecff]"><UserRound size={18}/></a>
        <button onClick={() => setCartOpen(true)} aria-label={`Abrir sacola, ${count} itens`} className="relative flex shrink-0 items-center gap-2 text-sm"><ShoppingBag size={19}/><span className="hidden sm:inline">Sacola</span><span className="grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#5b3cc4] px-1 text-[10px] text-white">{count}</span></button>
      </div>
      {mobileMenu && <nav className="grid gap-3 border-t border-[#eee3d2] px-6 py-4 text-sm md:hidden"><a href="#colecao" onClick={() => setMobileMenu(false)}>Loja</a><a href="#sobre" onClick={() => setMobileMenu(false)}>Nossa ideia</a><a href="#feito" onClick={() => setMobileMenu(false)}>Feito em 3D</a></nav>}
    </header>
    <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
  </>;
}
