import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductForm, type ProductFormValues } from "../../product-form";
import type { AdminCategory } from "@/components/admin/category-manager";

export default async function EditAdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data, error }, { data: categoryRows }] = await Promise.all([
    supabase.from("products").select("id,sku,name,slug,description,price_cents,status,featured,display_color,display_art,category_id,categories(name),product_specs(stock_quantity,material_name,filament_grams,print_minutes,weight_grams,package_height_cm,package_width_cm,package_length_cm)").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id,name,slug,is_active").order("name"),
  ]);
  if (!data && !error) notFound();
  const row = data as unknown as (ProductFormValues & { id: string; product_specs: ProductFormValues | ProductFormValues[] | null }) | null;
  const specs = Array.isArray(row?.product_specs) ? row.product_specs[0] : row?.product_specs;
  const initial = { ...row, ...(specs ?? {}) } as ProductFormValues;
  const categories = (categoryRows ?? []) as AdminCategory[];
  return <>
    <Link href="/admin/products" className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-[#817a8d] hover:text-[#5b3cc4]"><ArrowLeft size={14}/> Voltar à lista</Link>
    <header className="mb-7 flex items-start gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8e0ff] text-[#5b3cc4]"><Pencil size={18}/></span><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Catálogo da loja · {row?.sku}</p><h1 className="display mt-1 text-4xl font-bold">Editar produto</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#817a8d]">Atualize as informações, o preço, o estoque e a apresentação na loja.</p></div></header>
    {error && <div className="mb-5 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar este produto. Confira se as migrations do catálogo foram aplicadas.</div>}
    {row && <div className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-4 sm:p-7"><ProductForm initial={initial} categories={categories}/></div>}
  </>;
}
