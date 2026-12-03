"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Save } from "lucide-react";

export type ProductFormValues = {
  id?: string;
  sku?: string;
  name?: string;
  slug?: string;
  description?: string;
  price_cents?: number;
  status?: "draft" | "active" | "archived";
  featured?: boolean;
  display_color?: string;
  display_art?: "orb" | "flower" | "cube" | "wave" | "shell" | "loop";
  stock_quantity?: number;
  category_id?: string | null;
  material_name?: string | null;
  filament_grams?: number | null;
  print_minutes?: number | null;
  weight_grams?: number | null;
  package_height_cm?: number | null;
  package_width_cm?: number | null;
  package_length_cm?: number | null;
};

type CategoryOption = { id: string; name: string };

export function ProductForm({ initial = {}, categories = [], compact = false }: { initial?: ProductFormValues; categories?: CategoryOption[]; compact?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [name, setName] = useState(initial.name ?? "");
  const [sku, setSku] = useState(initial.sku ?? "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const price = Number(String(form.get("price") ?? "").replace(",", "."));
    const numberOrNull = (value: FormDataEntryValue | null) => value === null || value === "" ? null : Number(value);
    const slug = String(form.get("slug") || name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const payload = {
      sku: sku.trim().toUpperCase(), name: name.trim(), slug,
      description: String(form.get("description") ?? "").trim(),
      category_id: String(form.get("category_id") || "") || null,
      price_cents: Math.round(price * 100),
      status: String(form.get("status") ?? "draft"),
      featured: form.get("featured") === "on",
      display_color: String(form.get("display_color") || "#d8f16a"),
      display_art: String(form.get("display_art") || "orb"),
      stock_quantity: Number(form.get("stock_quantity") || 0),
      material_name: String(form.get("material_name") || "") || null,
      filament_grams: numberOrNull(form.get("filament_grams")),
      print_minutes: numberOrNull(form.get("print_minutes")),
      weight_grams: numberOrNull(form.get("weight_grams")),
      package_height_cm: numberOrNull(form.get("package_height_cm")),
      package_width_cm: numberOrNull(form.get("package_width_cm")),
      package_length_cm: numberOrNull(form.get("package_length_cm")),
    };

    try {
      const response = await fetch(initial.id ? `/api/admin/products/${initial.id}` : "/api/admin/products", {
        method: initial.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível salvar o produto.");
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro inesperado ao salvar.");
    } finally {
      setPending(false);
    }
  }

  return <form onSubmit={submit} className={`grid gap-4 ${compact ? "grid-cols-1 sm:grid-cols-2" : "sm:grid-cols-2"}`}>
    <label className="text-xs font-semibold text-[#514b60]">Nome do produto<input required minLength={2} maxLength={120} value={name} onChange={event => setName(event.target.value)} className="admin-input" placeholder="Ex.: Orbital"/></label>
    <label className="text-xs font-semibold text-[#514b60]">SKU<input required minLength={2} maxLength={60} value={sku} onChange={event => setSku(event.target.value)} className="admin-input" placeholder="SNS-ORB-001"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Preço (R$)<input required type="number" min="0.01" step="0.01" name="price" defaultValue={initial.price_cents ? (initial.price_cents / 100).toFixed(2) : ""} className="admin-input" placeholder="39,90"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Categoria<select name="category_id" defaultValue={initial.category_id ?? ""} className="admin-input"><option value="">Sem categoria</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    <label className="text-xs font-semibold text-[#514b60]">Status<select name="status" defaultValue={initial.status ?? "draft"} className="admin-input"><option value="draft">Rascunho</option><option value="active">Publicado</option><option value="archived">Arquivado</option></select></label>
    <label className="text-xs font-semibold text-[#514b60]">Cor da ilustração<input type="color" name="display_color" defaultValue={initial.display_color ?? "#d8f16a"} className="mt-2 h-12 w-full rounded-xl border border-[#e4deec] bg-white p-2"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Forma ilustrada<select name="display_art" defaultValue={initial.display_art ?? "orb"} className="admin-input"><option value="orb">Órbita</option><option value="flower">Flor</option><option value="cube">Geodo</option><option value="wave">Onda</option><option value="shell">Concha</option><option value="loop">Elo</option></select></label>
    <label className="text-xs font-semibold text-[#514b60]">Estoque disponível<input type="number" min="0" step="1" name="stock_quantity" defaultValue={initial.stock_quantity ?? 0} className="admin-input"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Material<input maxLength={80} name="material_name" defaultValue={initial.material_name ?? ""} className="admin-input" placeholder="PLA"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Consumo (g)<input type="number" min="0" name="filament_grams" defaultValue={initial.filament_grams ?? ""} className="admin-input" placeholder="45"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Tempo de impressão (min)<input type="number" min="0" name="print_minutes" defaultValue={initial.print_minutes ?? ""} className="admin-input" placeholder="150"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Peso embalado (g)<input type="number" min="1" name="weight_grams" defaultValue={initial.weight_grams ?? ""} className="admin-input" placeholder="250"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Altura da embalagem (cm)<input type="number" min="0.1" step="0.1" name="package_height_cm" defaultValue={initial.package_height_cm ?? ""} className="admin-input" placeholder="8"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Largura da embalagem (cm)<input type="number" min="0.1" step="0.1" name="package_width_cm" defaultValue={initial.package_width_cm ?? ""} className="admin-input" placeholder="12"/></label>
    <label className="text-xs font-semibold text-[#514b60]">Comprimento da embalagem (cm)<input type="number" min="0.1" step="0.1" name="package_length_cm" defaultValue={initial.package_length_cm ?? ""} className="admin-input" placeholder="16"/></label>
    <label className="flex items-center gap-2 self-end pb-3 text-xs font-semibold text-[#514b60]"><input type="checkbox" name="featured" defaultChecked={initial.featured ?? false} className="h-4 w-4 accent-[#5b3cc4]"/> Destacar na vitrine</label>
    <label className="sm:col-span-2 text-xs font-semibold text-[#514b60]">Descrição<textarea name="description" maxLength={3000} rows={3} defaultValue={initial.description ?? ""} className="admin-input h-auto py-3" placeholder="Descreva a peça e suas sensações"/></label>
    {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-[#fff0ed] px-3 py-2.5 text-xs text-[#a74438]">{error}</p>}
    {saved && <p role="status" className="sm:col-span-2 flex items-center gap-2 rounded-xl bg-[#eff5d4] px-3 py-2.5 text-xs font-semibold text-[#536512]"><Check size={14}/> Produto salvo.</p>}
    <button disabled={pending} className="sm:col-span-2 flex h-11 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-xs font-bold text-white transition hover:bg-[#462b9f] disabled:opacity-60"><Save size={15}/>{pending ? "Salvando..." : initial.id ? "Salvar alterações" : "Cadastrar produto"}</button>
  </form>;
}
