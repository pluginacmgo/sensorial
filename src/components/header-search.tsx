"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { formatPrice, type Product } from "@/data/products";
import { ProductArt } from "@/components/product-art";

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function HeaderSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [matches, setMatches] = useState<Product[]>([]);
  useEffect(() => {
    const term = query.trim();
    if (!term) { setMatches([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/storefront/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then(response => response.ok ? response.json() : { products: [] })
        .then(data => setMatches(data.products ?? []))
        .catch(() => { if (!controller.signal.aborted) setMatches([]); });
    }, 160);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  function goToResults(event?: FormEvent) {
    event?.preventDefault();
    const value = query.trim();
    if (!value) return;
    setFocused(false);
    router.push(`/buscar?q=${encodeURIComponent(value)}`);
  }

  function chooseSuggestion(name: string) {
    setQuery(name);
    setFocused(false);
    router.push(`/buscar?q=${encodeURIComponent(name)}`);
  }

  return <div className="relative w-full">
    <form onSubmit={goToResults} role="search" className="flex h-10 items-center gap-2 rounded-full border border-[#e5d9c9] bg-white/75 px-3.5 transition focus-within:border-[#5b3cc4] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#5b3cc4]/10 sm:h-11 sm:px-4">
      <Search size={17} className="shrink-0 text-[#7b6bb4]" />
      <input
        value={query}
        onChange={event => setQuery(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label="Buscar produtos"
        aria-autocomplete="list"
        placeholder="Buscar produtos..."
        className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#9690a0] sm:text-sm"
      />
      <button type="submit" aria-label="Ver resultados" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#5b3cc4] text-white transition hover:bg-[#462b9f]"><ArrowRight size={14}/></button>
    </form>

    {focused && query.trim() && <div role="listbox" className="absolute left-0 right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl border border-[#eee3d2] bg-[#fffdf8] p-2 shadow-[0_18px_48px_rgba(40,30,65,.16)]">
      <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#9a91aa]">Sugestões de produtos</p>
      {matches.map(product => <button key={product.id} role="option" aria-selected="false" onMouseDown={event => event.preventDefault()} onClick={() => chooseSuggestion(product.name)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-[#f1ecff]">
        <ProductArt art={product.art} color={product.color} className="h-11 w-11 shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-[#29233e]">{product.name}</span><span className="block truncate text-[11px] text-[#817a8d]">{product.category}</span></span>
        <span className="text-xs font-semibold text-[#5b3cc4]">{formatPrice(product.price)}</span>
      </button>)}
      {matches.length === 0 && <p className="px-3 py-3 text-xs text-[#817a8d]">Nenhum produto encontrado com esse termo.</p>}
      <button onMouseDown={event => event.preventDefault()} onClick={() => goToResults()} className="mt-1 flex w-full items-center justify-between border-t border-[#eee3d2] px-3 py-3 text-xs font-semibold text-[#5b3cc4] hover:text-[#462b9f]">Ver resultados para “{query}” <ArrowRight size={14}/></button>
    </div>}
  </div>;
}
