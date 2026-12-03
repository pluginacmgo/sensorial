"use client";

import { Check, Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/data/products";
import { useCartStore } from "@/stores/cart";
import { useCustomerPreferences } from "@/stores/customer-preferences";

const colors = [
  { name: "Sálvia", hex: "#94a98b" },
  { name: "Areia", hex: "#d7b994" },
  { name: "Lavanda", hex: "#a6a9c9" },
  { name: "Terracota", hex: "#c9826d" },
];

export function ProductDetailPurchase({ product }: { product: Product }) {
  const [color, setColor] = useState(colors[0].name);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const add = useCartStore(state => state.add);
  const isFavorite = useCustomerPreferences(state => state.favorites.includes(product.id));
  const toggleFavorite = useCustomerPreferences(state => state.toggleFavorite);

  function addToBag() {
    add(product, color, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  }

  return <div>
    <div>
      <p className="text-sm font-semibold">Escolha sua cor <span className="font-normal text-[#817a8d]">· {color}</span></p>
      <div className="mt-3 flex gap-3">{colors.map(option => <button key={option.name} type="button" onClick={() => setColor(option.name)} aria-label={`Cor ${option.name}`} aria-pressed={color === option.name} className={`grid h-10 w-10 place-items-center rounded-full border-2 transition ${color === option.name ? "border-[#5b3cc4]" : "border-transparent hover:border-[#b9accf]"}`}><span className="grid h-7 w-7 place-items-center rounded-full" style={{ backgroundColor: option.hex }}>{color === option.name && <Check size={15} className="text-white drop-shadow"/>}</span></button>)}</div>
    </div>
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <div className="flex h-12 items-center rounded-full border border-[#ddd4e8] bg-white"><button type="button" aria-label="Diminuir quantidade" onClick={() => setQuantity(value => Math.max(1, value - 1))} className="grid h-12 w-11 place-items-center rounded-l-full text-[#5b3cc4] hover:bg-[#f6f3ff]"><Minus size={15}/></button><span aria-live="polite" className="w-7 text-center text-sm font-semibold">{quantity}</span><button type="button" aria-label="Aumentar quantidade" onClick={() => setQuantity(value => Math.min(99, value + 1))} className="grid h-12 w-11 place-items-center rounded-r-full text-[#5b3cc4] hover:bg-[#f6f3ff]"><Plus size={15}/></button></div>
      <button type="button" onClick={addToBag} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] px-6 text-sm font-bold text-white transition hover:bg-[#462b9f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5b3cc4]"><ShoppingBag size={17}/>{added ? "Adicionado à sacola" : "Adicionar à sacola"}</button>
      <button type="button" onClick={() => toggleFavorite(product.id)} aria-pressed={isFavorite} aria-label={isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"} className={`grid h-12 w-12 place-items-center rounded-full border border-[#ddd4e8] ${isFavorite ? "text-[#ff7867]" : "text-[#5b3cc4]"}`}><Heart size={18} fill={isFavorite ? "currentColor" : "none"}/></button>
    </div>
    <p className="mt-3 min-h-5 text-center text-xs text-[#5b3cc4]" role="status">{added ? `${quantity} ${quantity === 1 ? "unidade adicionada" : "unidades adicionadas"} · ${color}` : ""}</p>
  </div>;
}
