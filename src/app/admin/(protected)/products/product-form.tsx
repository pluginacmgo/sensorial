"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, PackageCheck, Save, Store } from "lucide-react";
import { ProductArt } from "@/components/product-art";

export type ProductFormValues = {
  id?: string; sku?: string; name?: string; slug?: string; description?: string; price_cents?: number;
  status?: "draft" | "active" | "archived"; featured?: boolean; display_color?: string;
  display_art?: "orb" | "flower" | "cube" | "wave" | "shell" | "loop"; stock_quantity?: number;
  category_id?: string | null; material_name?: string | null; filament_grams?: number | null; print_minutes?: number | null;
  weight_grams?: number | null; package_height_cm?: number | null; package_width_cm?: number | null; package_length_cm?: number | null;
};

type CategoryOption = { id: string; name: string };
const artOptions = [{ id: "orb", name: "Órbita" }, { id: "flower", name: "Flor" }, { id: "cube", name: "Geodo" }, { id: "wave", name: "Onda" }, { id: "shell", name: "Concha" }, { id: "loop", name: "Elo" }] as const;
const input = "admin-input";

function slugify(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

export function ProductForm({ initial = {}, categories = [], compact = false }: { initial?: ProductFormValues; categories?: CategoryOption[]; compact?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(""); const [saved, setSaved] = useState(false); const [pending, setPending] = useState(false);
  const [name, setName] = useState(initial.name ?? ""); const [sku, setSku] = useState(initial.sku ?? "");
  const [slug, setSlug] = useState(initial.slug ?? ""); const [slugEdited, setSlugEdited] = useState(Boolean(initial.slug));
  const [art, setArt] = useState<ProductFormValues["display_art"]>(initial.display_art ?? "orb");
  const [color, setColor] = useState(initial.display_color ?? "#d8f16a");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSaved(false); setPending(true);
    const form = new FormData(event.currentTarget);
    const price = Number(String(form.get("price") ?? "").replace(",", "."));
    const numberOrNull = (value: FormDataEntryValue | null) => value === null || value === "" ? null : Number(value);
    const payload = {
      sku: sku.trim().toUpperCase(), name: name.trim(), slug: slugify(slug || name),
      description: String(form.get("description") ?? "").trim(), category_id: String(form.get("category_id") || "") || null,
      price_cents: Math.round(price * 100), status: String(form.get("status") ?? "draft"), featured: form.get("featured") === "on",
      display_color: color, display_art: art, stock_quantity: Number(form.get("stock_quantity") || 0),
      material_name: String(form.get("material_name") || "") || null, filament_grams: numberOrNull(form.get("filament_grams")),
      print_minutes: numberOrNull(form.get("print_minutes")), weight_grams: numberOrNull(form.get("weight_grams")),
      package_height_cm: numberOrNull(form.get("package_height_cm")), package_width_cm: numberOrNull(form.get("package_width_cm")), package_length_cm: numberOrNull(form.get("package_length_cm")),
    };
    try {
      const response = await fetch(initial.id ? `/api/admin/products/${initial.id}` : "/api/admin/products", { method: initial.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) {
        const details = result.details && typeof result.details === "object" ? Object.values(result.details as Record<string, unknown>).flat().filter((item): item is string => typeof item === "string") : [];
        throw new Error([result.error || "Não foi possível salvar o produto.", ...details].join(" "));
      }
      setSaved(true); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Erro inesperado ao salvar."); }
    finally { setPending(false); }
  }

  return <form onSubmit={submit} className="space-y-4">
    <section className="rounded-2xl border border-[#eee8f4] bg-white p-4 sm:p-5">
      <SectionTitle index="01" title="Identificação" description="Nome, código interno e endereço do produto na loja."/>
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Nome do produto<input required minLength={2} maxLength={120} value={name} onChange={event => { const value = event.target.value; setName(value); if (!slugEdited) setSlug(slugify(value)); }} className={input} placeholder="Ex.: Peça sensorial"/></label>
        <label className="text-xs font-semibold text-[#514b60]">SKU · código de estoque<input required minLength={2} maxLength={60} value={sku} onChange={event => setSku(event.target.value.toUpperCase())} className={input} placeholder="SEN-001"/></label>
        <label className="text-xs font-semibold text-[#514b60]">URL do produto<input required minLength={2} maxLength={140} value={slug} onChange={event => { setSlug(event.target.value); setSlugEdited(true); }} onBlur={() => setSlug(slugify(slug))} className={input} placeholder="peca-sensorial"/><span className="mt-1 block text-[10px] font-normal text-[#918b9c]">sensorial.com.br/produto/{slug || "url-do-produto"}</span></label>
        <label className="text-xs font-semibold text-[#514b60] sm:col-span-2">Descrição<textarea name="description" maxLength={3000} rows={3} defaultValue={initial.description ?? ""} className={`${input} h-auto py-3`} placeholder="Materiais, textura, dimensões e o que torna esta peça especial."/><span className="mt-1 block text-[10px] font-normal text-[#918b9c]">Até 3.000 caracteres. Escreva pensando nas dúvidas de quem está escolhendo.</span></label>
      </div>
    </section>

    <section className="rounded-2xl border border-[#eee8f4] bg-white p-4 sm:p-5">
      <SectionTitle index="02" title="Preço e publicação" description="Defina como o item aparece e é organizado na loja."/>
      <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#514b60]">Preço de venda<input required type="number" min="0.01" step="0.01" name="price" defaultValue={initial.price_cents ? (initial.price_cents / 100).toFixed(2) : ""} className={input} placeholder="0,00"/><span className="mt-1 block text-[10px] font-normal text-[#918b9c]">Valor em reais. O pagamento aceita até R$ 1.000.000,00 por produto.</span></label>
        <label className="text-xs font-semibold text-[#514b60]">Categoria<select name="category_id" defaultValue={initial.category_id ?? ""} className={input}><option value="">Sem categoria</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{categories.length === 0 && <span className="mt-1 block text-[10px] font-normal text-[#a74438]">Crie uma categoria na seção acima para organizar este item.</span>}</label>
        <label className="text-xs font-semibold text-[#514b60]">Situação<select name="status" defaultValue={initial.status ?? "draft"} className={input}><option value="draft">Rascunho · só no admin</option><option value="active">Publicado · visível na loja</option><option value="archived">Arquivado · fora de venda</option></select></label>
        <label className="flex items-center gap-3 rounded-xl bg-[#f7f4fb] px-4 py-3 text-xs font-semibold text-[#514b60]"><input type="checkbox" name="featured" defaultChecked={initial.featured ?? false} className="h-4 w-4 accent-[#5b3cc4]"/> Marcar como destaque na loja</label>
      </div>
    </section>

    <section className="rounded-2xl border border-[#eee8f4] bg-white p-4 sm:p-5">
      <SectionTitle index="03" title="Aparência da vitrine" description="Configure a ilustração usada como imagem provisória do produto."/>
      <div className="mt-4 grid gap-5 sm:grid-cols-[140px_1fr] sm:items-center"><div className="mx-auto w-36"><ProductArt art={art ?? "orb"} color={color} className="aspect-square w-full rounded-[28px]"/></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#514b60]">Ilustração<select value={art} onChange={event => setArt(event.target.value as ProductFormValues["display_art"])} className={input}>{artOptions.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label><label className="text-xs font-semibold text-[#514b60]">Cor de fundo<input type="color" value={color} onChange={event => setColor(event.target.value)} className="mt-1 h-11 w-full cursor-pointer rounded-xl border border-[#e4deec] bg-white p-1.5"/></label></div></div>
    </section>

    <section className="rounded-2xl border border-[#eee8f4] bg-white p-4 sm:p-5">
      <SectionTitle index="04" title="Estoque e envio" description="Dados de produção e embalagem usados para controlar estoque e calcular frete."/>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Unidades disponíveis" name="stock_quantity" value={initial.stock_quantity ?? 0} min="0" step="1" hint="O checkout reserva a quantidade vendida."/><Field label="Material" name="material_name" value={initial.material_name ?? ""} placeholder="PLA"/><Field label="Filamento usado (g)" name="filament_grams" value={initial.filament_grams ?? ""} min="0" step="1" placeholder="Opcional"/><Field label="Tempo de impressão (min)" name="print_minutes" value={initial.print_minutes ?? ""} min="0" step="1" placeholder="Opcional"/><Field label="Peso embalado (g)" name="weight_grams" value={initial.weight_grams ?? ""} min="1" step="1" hint="Obrigatório para cotar frete."/><Field label="Altura da embalagem (cm)" name="package_height_cm" value={initial.package_height_cm ?? ""} min="0.1" step="0.1"/><Field label="Largura da embalagem (cm)" name="package_width_cm" value={initial.package_width_cm ?? ""} min="0.1" step="0.1"/><Field label="Comprimento da embalagem (cm)" name="package_length_cm" value={initial.package_length_cm ?? ""} min="0.1" step="0.1"/></div>
      <p className="mt-4 flex items-start gap-2 rounded-xl bg-[#fff7e7] p-3 text-[11px] leading-5 text-[#786544]"><PackageCheck size={15} className="mt-0.5 shrink-0"/> Para publicar e vender, informe estoque, peso e as três dimensões da embalagem. O checkout usa esses valores ao consultar as transportadoras.</p>
    </section>

    {(error || saved) && <p role={error ? "alert" : "status"} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold ${error ? "bg-[#fff0ed] text-[#a74438]" : "bg-[#eff5d4] text-[#536512]"}`}>{error ? <CircleAlert size={15}/> : <Check size={15}/>} {error || "Produto salvo com sucesso."}</p>}
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#29233e] p-4 sm:px-5 ${compact ? "" : "sticky bottom-3 z-10 shadow-xl"}`}><span className="text-[11px] text-white/70">{initial.id ? `SKU ${initial.sku}` : "Confira os dados antes de salvar."}</span><button disabled={pending} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#ddf46a] px-6 text-xs font-bold text-[#29233e] transition hover:bg-white disabled:opacity-60"><Save size={15}/>{pending ? "Salvando…" : initial.id ? "Salvar alterações" : "Cadastrar produto"}<Store size={14}/></button></div>
  </form>;
}

function SectionTitle({ index, title, description }: { index: string; title: string; description: string }) { return <div className="flex items-start gap-3"><span className="display grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f1ecff] text-xs font-bold text-[#5b3cc4]">{index}</span><div><h3 className="text-sm font-bold text-[#29233e]">{title}</h3><p className="mt-1 text-[10px] leading-4 text-[#918b9c]">{description}</p></div></div>; }
function Field({ label, name, value, min, step, placeholder, hint }: { label: string; name: string; value: string | number; min?: string; step?: string; placeholder?: string; hint?: string }) { return <label className="text-xs font-semibold text-[#514b60]">{label}<input type={name === "material_name" ? "text" : "number"} name={name} min={min} step={step} maxLength={name === "material_name" ? 80 : undefined} defaultValue={value} placeholder={placeholder} className={input}/>{hint && <span className="mt-1 block text-[10px] font-normal text-[#918b9c]">{hint}</span>}</label>; }
