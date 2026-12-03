"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { useCartStore, type CartItem } from "@/stores/cart";
import { useCustomerPreferences } from "@/stores/customer-preferences";

export function CustomerSync() {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) return;
    const supabase = createClient();
    let activeUser: string | null = null;
    let loadedUser: string | null = null;
    let ready = false;
    let saveTimer: number | undefined;
    let requestSequence = 0;
    async function syncUser(userId?: string) {
      const nextUser = userId ?? null;
      const sequence = ++requestSequence;
      activeUser = nextUser; ready = false;
      if (nextUser && loadedUser === nextUser) { ready = true; return; }
      window.clearTimeout(saveTimer);
      if (!nextUser) {
        if (loadedUser) useCartStore.getState().clear();
        loadedUser = null;
        useCustomerPreferences.getState().setFavorites([]);
        return;
      }
      if (loadedUser && loadedUser !== nextUser) {
        useCartStore.getState().clear();
        useCustomerPreferences.getState().setFavorites([]);
        loadedUser = null;
      }
      try {
        const response = await fetch("/api/customer/preferences", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (sequence !== requestSequence) return;
        useCustomerPreferences.getState().setFavorites(Array.isArray(data.favorite_slugs) ? data.favorite_slugs : []);
        const saved = Array.isArray(data.cart_items) ? data.cart_items as CartItem[] : [];
        const merged = new Map<string, CartItem>();
        for (const item of [...saved, ...useCartStore.getState().items]) {
          const key = `${item.product.id}\u0000${item.color}`;
          const previous = merged.get(key);
          merged.set(key, previous ? { ...previous, quantity: Math.min(99, previous.quantity + item.quantity) } : item);
        }
        if (merged.size) useCartStore.getState().replace([...merged.values()]);
        loadedUser = nextUser;
      } catch { /* compras seguem disponíveis mesmo sem rede */ }
      finally { if (sequence === requestSequence) { ready = true; queueSave(); } }
    }
    function queueSave() {
      if (!activeUser || !ready) return;
      window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        if (!activeUser || !ready) return;
        const items = useCartStore.getState().items;
        const favorites = useCustomerPreferences.getState().favorites;
        void fetch("/api/customer/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favorite_slugs: favorites, cart_items: items.map(item => ({ slug: item.product.id, quantity: item.quantity, color: item.color })) }) });
      }, 700);
    }
    void supabase.auth.getUser().then(({ data }) => syncUser(data.user?.id)).catch(() => {});
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { void syncUser(session?.user.id); });
    const unsubscribeCart = useCartStore.subscribe(queueSave);
    const unsubscribeFavorites = useCustomerPreferences.subscribe(queueSave);
    return () => { requestSequence++; window.clearTimeout(saveTimer); unsubscribeCart(); unsubscribeFavorites(); subscription.unsubscribe(); };
  }, []);
  return null;
}
