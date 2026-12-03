"use client";

import { useState } from "react";
import { Check, Heart, Plus } from "lucide-react";
import Link from "next/link";
import { products as defaultProducts, formatPrice, type Product } from "@/data/products";
import { ProductArt } from "@/components/product-art";
import { useCartStore } from "@/stores/cart";
import { useCustomerPreferences } from "@/stores/customer-preferences";

const tones = [{ name: "Sálvia", hex: "#94a98b" }, { name: "Areia", hex: "#d7b994" }, { name: "Lavanda", hex: "#a6a9c9" }, { name: "Terracota", hex: "#c9826d" }];

export function ProductGrid({ products = defaultProducts }: { products?: Product[] }) {
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const add = useCartStore(state => state.add);
  const favorites = useCustomerPreferences(state => state.favorites);
  const toggleFavorite = useCustomerPreferences(state => state.toggleFavorite);
  const categories = [...new Set(products.map(product => product.category))];
  const filtered = products.filter(product => activeCategory === "Todos" || product.category === activeCategory);

  function addToCart(product: Product) {
    const color = selectedColors[product.id] || tones[0].name;
    add(product, color);
    setNotice(`${product.name} adicionado à sacola`);
    window.setTimeout(() => setNotice(""), 2400);
  }

  return <>
    <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2">{["Todos", ...categories].map(category => <button key={category} onClick={() => setActiveCategory(category)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition ${activeCategory === category ? "bg-[#5b3cc4] text-white" : "bg-[#eeeee7] text-[#626b60] hover:bg-[#e4e6dc]"}`}>{category}</button>)}<span className="ml-auto hidden text-xs text-[#999d93] sm:block">{filtered.length} peças</span></div>
    {filtered.length === 0 ? <div className="mt-5 rounded-2xl bg-[#f6f3ff] p-7 text-center text-sm text-[#817a8d]">Nenhum produto publicado ainda. Volte em breve para descobrir a coleção.</div> : <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 lg:grid-cols-3">{filtered.map(product => <article key={product.id} className="group min-w-0"><div className="relative"><Link href={`/produto/${product.id}`} aria-label={`Ver ${product.name}`}><ProductArt art={product.art} color={product.color} className="aspect-[.92] w-full rounded-[22px] transition duration-500 group-hover:rounded-[32px] sm:rounded-[28px]"/></Link><button type="button" aria-pressed={favorites.includes(product.id)} aria-label={favorites.includes(product.id) ? `Remover ${product.name} dos favoritos` : `Salvar ${product.name} nos favoritos`} onClick={() => toggleFavorite(product.id)} className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-[#fff9ed]/85 transition hover:bg-white ${favorites.includes(product.id) ? "text-[#ff7867]" : "text-[#64715f]"}`}><Heart size={16} strokeWidth={1.7} fill={favorites.includes(product.id) ? "currentColor" : "none"}/></button>{product.label && <span className="absolute left-3 top-3 rounded-full bg-[#fff9ed]/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[.12em] text-[#52684b] sm:left-4 sm:top-4 sm:text-[10px]">{product.label}</span>}<span className="absolute bottom-3 left-3 rounded-full bg-[#fff9ed]/90 px-2.5 py-1 text-[9px] text-[#72786f] sm:left-4 sm:bottom-4 sm:text-[10px]">{product.category}</span></div>
      <div className="px-0.5 pt-3 sm:px-1 sm:pt-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><Link href={`/produto/${product.id}`} className="truncate text-base font-semibold hover:text-[#5b3cc4] sm:text-lg">{product.name}</Link><p className="mt-1 hidden text-[13px] text-[#767080] sm:block">{product.description}</p></div><span className="whitespace-nowrap text-xs font-semibold sm:text-sm">{formatPrice(product.price)}</span></div><div className="mt-3 flex items-center gap-1.5" aria-label="Escolha uma cor">{tones.map(tone => <button key={tone.name} title={tone.name} aria-label={tone.name} onClick={() => setSelectedColors(state => ({ ...state, [product.id]: tone.name }))} className={`grid h-[19px] w-[19px] place-items-center rounded-full border ${selectedColors[product.id] === tone.name || (!selectedColors[product.id] && tone.name === tones[0].name) ? "border-[#5b3cc4]" : "border-transparent"}`}><span className="h-[13px] w-[13px] rounded-full" style={{ background: tone.hex }}>{(selectedColors[product.id] || tones[0].name) === tone.name && <Check className="h-[13px] w-[13px] p-[2px] text-white"/>}</span></button>)}</div><button onClick={() => addToCart(product)} className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-full border border-[#d4c7b8] text-[11px] font-semibold transition hover:border-[#5b3cc4] hover:bg-[#5b3cc4] hover:text-white sm:mt-4 sm:h-10 sm:text-xs">Adicionar à sacola <Plus size={13}/></button></div>
    </article>)}</div>}
    {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#29233e] px-5 py-3 text-xs font-medium text-white shadow-xl"><Check size={15}/>{notice}</div>}
  </>;
}
