import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ProductForm, type ProductFormValues } from "./product-form";

const PAGE_SIZE = 20;

type ProductRow = ProductFormValues & { id: string; sku: string; name: string; price_cents: number; status: "draft" | "active" | "archived"; stock_quantity: number; categories: { name: string } | null; product_specs: Pick<ProductFormValues, "stock_quantity" | "material_name" | "filament_grams" | "print_minutes"> | Pick<ProductFormValues, "stock_quantity" | "material_name" | "filament_grams" | "print_minutes">[] | null };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const requestedPage = Number(params.page ?? 1);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const supabase = await createClient();
  const [{ data: products, error, count }, { data: categories }] = await Promise.all([
    supabase.from("products").select("id,sku,name,slug,description,price_cents,status,featured,display_color,display_art,category_id,created_at,categories(name),product_specs(stock_quantity,material_name,filament_grams,print_minutes,weight_grams,package_height_cm,package_width_cm,package_length_cm)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from("categories").select("id,name").eq("is_active", true).order("name"),
  ]);
  const categoryOptions = categories ?? [];

  return <>
    <header className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Catálogo</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Produtos</h1><p className="mt-2 text-sm text-[#817a8d]">Cadastre itens, preços, estoque e ficha de produção.</p></header>
    {error && <div className="mb-6 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar os produtos. Confira se a migration inicial foi aplicada no Supabase.</div>}
    <section className="mb-8 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7"><h2 className="display mb-5 text-xl font-bold">Novo produto</h2><ProductForm categories={categoryOptions}/></section>
    <section className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7"><div className="mb-5 flex items-end justify-between"><div><h2 className="display text-xl font-bold">Catálogo cadastrado</h2><p className="mt-1 text-xs text-[#918b9c]">{count ?? 0} produtos · página {page} de {Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))}</p></div></div>
      {!error && products?.length === 0 && <p className="rounded-xl bg-[#f6f3ff] p-5 text-sm text-[#817a8d]">Ainda não há produtos no banco. Use o formulário acima para criar o primeiro.</p>}
      {products && products.length > 0 && <div className="space-y-3">{(products as unknown as ProductRow[]).map(rawProduct => { const specs = Array.isArray(rawProduct.product_specs) ? rawProduct.product_specs[0] : rawProduct.product_specs; const product = { ...rawProduct, ...(specs ?? {}) }; return <details key={product.id} className="group rounded-2xl border border-[#eee8f4] bg-white"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-4"><div><p className="text-sm font-bold">{product.name} <span className="ml-1 text-[11px] font-medium text-[#918b9c]">{product.sku}</span></p><p className="mt-1 text-xs text-[#817a8d]">{product.categories?.name ?? "Sem categoria"} · {product.stock_quantity ?? 0} un. em estoque</p></div><div className="flex items-center gap-3"><span className="text-sm font-bold text-[#5b3cc4]">{(product.price_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${product.status === "active" ? "bg-[#eff5d4] text-[#536512]" : product.status === "draft" ? "bg-[#fff0ed] text-[#a74438]" : "bg-[#efedf2] text-[#767080]"}`}>{product.status === "active" ? "Publicado" : product.status === "draft" ? "Rascunho" : "Arquivado"}</span></div></summary><div className="border-t border-[#eee8f4] p-4 sm:p-5"><ProductForm initial={product} categories={categoryOptions} compact/></div></details>; })}</div>}
      {(count ?? 0) > PAGE_SIZE && <nav aria-label="Paginação de produtos" className="mt-6 flex items-center justify-between border-t border-[#eee8f4] pt-4 text-sm"><Link aria-disabled={page <= 1} className={`rounded-lg px-3 py-2 font-semibold ${page <= 1 ? "pointer-events-none text-[#b8b2c1]" : "text-[#5b3cc4] hover:bg-[#f1ecff]"}`} href={`/admin/products?page=${page - 1}`}>Anterior</Link><span className="text-xs text-[#817a8d]">{page} / {Math.ceil((count ?? 0) / PAGE_SIZE)}</span><Link aria-disabled={page >= Math.ceil((count ?? 0) / PAGE_SIZE)} className={`rounded-lg px-3 py-2 font-semibold ${page >= Math.ceil((count ?? 0) / PAGE_SIZE) ? "pointer-events-none text-[#b8b2c1]" : "text-[#5b3cc4] hover:bg-[#f1ecff]"}`} href={`/admin/products?page=${page + 1}`}>Próxima</Link></nav>}
    </section>
  </>;
}
