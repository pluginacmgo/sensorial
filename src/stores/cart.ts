"use client";

import { create } from "zustand";
import type { Product } from "@/data/products";

export type CartItem = { product: Product; quantity: number; color: string };
type CartState = {
  items: CartItem[];
  add: (product: Product, color: string, quantity?: number) => void;
  changeQuantity: (id: string, color: string, amount: number) => void;
  replace: (items: CartItem[]) => void;
  replace: (items: CartItem[]) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>((set) => ({
  items: [],
  add: (product, color, quantity = 1) => set(state => {
    const exists = state.items.some(item => item.product.id === product.id && item.color === color);
    return { items: exists
      ? state.items.map(item => item.product.id === product.id && item.color === color ? { ...item, quantity: item.quantity + quantity } : item)
      : [...state.items, { product, color, quantity }] };
  }),
  changeQuantity: (id, color, amount) => set(state => ({ items: state.items
    .map(item => item.product.id === id && item.color === color ? { ...item, quantity: item.quantity + amount } : item)
    .filter(item => item.quantity > 0) })),
  replace: items => set({ items }),
  replace: items => set({ items }),
  clear: () => set({ items: [] }),
}));
