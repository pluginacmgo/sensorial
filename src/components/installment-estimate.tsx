"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/data/products";

const marks = [
  <svg key="visa" viewBox="0 0 48 30" aria-label="Visa" className="h-7 w-11"><rect width="48" height="30" rx="5" fill="#fff"/><path fill="#1a1f71" d="M18 20h-3l2-11h3zm11-10.7c-.6-.2-1.5-.5-2.7-.5-3 0-5.1 1.5-5.1 3.7 0 1.6 1.5 2.5 2.7 3 1.2.6 1.6.9 1.6 1.4 0 .8-1 1.2-2 1.2-1.3 0-2-.2-3.1-.7l-.4-.2-.4 2.4c.8.4 2.1.7 3.6.7 3.2 0 5.3-1.5 5.3-3.9 0-1.3-.8-2.3-2.6-3.1-1.1-.5-1.8-.9-1.8-1.4 0-.5.6-1 1.8-1 .9 0 1.6.2 2.1.4l.3.1.5-2.1zm8.1-.3h-2.3c-.7 0-1.2.2-1.5.9l-4.3 10.1h3.2l.6-1.7h3.9l.4 1.7H44zm-3.4 7.1 1.2-3.3.7 3.3zM12.8 9l-3 7.5-.3-1.5c-.6-1.8-2.5-3.8-4.7-4.8l2.8 10.1H11l5.1-11.3z"/><path fill="#f7a600" d="M5 9H.1L0 9.3c3.8.9 6.4 3 7.5 5.7L6.4 10c-.2-.7-.7-1-1.4-1"/></svg>,
  <svg key="mc" viewBox="0 0 48 30" aria-label="Mastercard" className="h-7 w-11"><rect width="48" height="30" rx="5" fill="#fff"/><circle cx="20" cy="15" r="8" fill="#eb001b"/><circle cx="28" cy="15" r="8" fill="#f79e1b"/><path fill="#ff5f00" d="M24 8.1a8 8 0 0 1 0 13.8 8 8 0 0 1 0-13.8"/></svg>,
  <svg key="elo" viewBox="0 0 48 30" aria-label="Elo" className="h-7 w-11"><rect width="48" height="30" rx="5" fill="#fff"/><path fill="#00a4e0" d="M9 15a7 7 0 0 1 13.5-2.5h-3.4a3.7 3.7 0 0 0-6.8 2.5c0 .4 0 .8.2 1.1h-3.3A7 7 0 0 1 9 15"/><path fill="#ef4123" d="M23 9h3v8h-3z"/><path fill="#f9b500" d="M29 9h3v8h-3z"/><path fill="#222" d="M34 11h3v6h-3z"/></svg>,
  <svg key="amex" viewBox="0 0 48 30" aria-label="American Express" className="h-7 w-11"><rect width="48" height="30" rx="5" fill="#1677c8"/><path fill="#fff" d="M5 12h10l1 2 1-2h10v6h-2v-4l-2 4h-2l-2-4v4h-6l-.7-1.5H9l-.7 1.5H5l3-6zm4.8 2.7h2.4L11 12zm15.2-2.7h10v1.8h-7v.5h6.8v1.6H28v.5h7V18H25z"/></svg>,
];

export function InstallmentEstimate({ price }: { price: number }) {
  const [max, setMax] = useState(12);
  useEffect(() => { fetch("/api/checkout/config").then(response => response.ok ? response.json() : null).then(data => { if (data?.maxInstallments) setMax(data.maxInstallments); }).catch(() => {}); }, []);
  const count = Math.max(1, Math.min(12, max));
  return <aside className="mt-4 rounded-2xl border border-[#e6def3] bg-white/80 p-4" aria-label="Estimativa de parcelamento">
    <div className="flex items-center justify-between gap-3"><p className="text-xs font-bold text-[#514b60]">Em até {count}x de {formatPrice(price / count)} no cartão</p><div className="flex gap-1">{marks}</div></div>
    <p className="mt-2 text-[10px] leading-4 text-[#817a8d]">Simulação estimada. Parcelas, juros e valores exatos são confirmados no checkout após informar o cartão.</p>
  </aside>;
}
