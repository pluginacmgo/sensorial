import Link from "next/link";
import { ArrowDown, Box, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Plus, Tags } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CategoryManager, type AdminCategory } from "@/components/admin/category-manager";
import { ProductArt } from "@/components/product-art";
import { ProductForm, type ProductFormValues } from "./product-form";

const PAGE_SIZE = 20;
type ProductRow = ProductFormValues & { id: string; sku: string; name: string; slug: string; price_cents: number; status: "draft" | "active" | "archived"; stock_quantity: number; categories: { name: string } | null; product_specs: Pick<ProductFormValues, "stock_quantity" | "material_name" | "filament_grams" | "print_minutes" | "weight_grams" | "package_height_cm" | "package_width_cm" | "package_length_cm"> | Pick<ProductFormValues, "stock_quantity" | "material_name" | "filament_grams" | "print_minutes" | "weight_grams" | "package_height_cm" | "package_width_cm" | "package_length_cm">[] | null };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams; const requestedPage = Number(params.page ?? 1);
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const supabase = await createClient();
  const [{ data: products, error, count }, { data: categories, error: categoryError }] = await Promise.all([
    supabase.from("products").select("id,sku,name,slug,description,price_cents,status,featured,display_color,display_art,category_id,created_at,categories(name),product_specs(stock_quantity,material_name,filament_grams,print_minutes,weight_grams,package_height_cm,package_width_cm,package_length_cm)", { count: "exact" }).order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
    supabase.from("categories").select("id,name,slug,is_active").order("name"),
  ]);
  const categoryList = (categories ?? []) as AdminCategory[];
  const activeCategories = categoryList.filter(category => category.is_active);
  const rows = (products ?? []) as unknown as ProductRow[];
  const activeCount = rows.filter(product => product.status === "active").length;
  const draftCount = rows.filter(product => product.status === "draft").length;

  return <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Catálogo da loja</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Produtos</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#817a8d]">Cadastre peças, organize categorias e mantenha preços, estoque e envio em ordem.</p></div><a href="#novo-produto" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#5b3cc4] px-5 text-xs font-bold text-white transition hover:bg-[#462b9f]"><Plus size={16}/> Novo produto</a></header>
    {error && <div className="mb-5 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar os produtos. Confira as variáveis e migrations do Supabase.</div>}
    {categoryError && <div className="mb-5 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar as categorias. Confira a migration inicial do Supabase.</div>}

    <section className="mb-6 grid gap-3 sm:grid-cols-3">
      <Metric icon={<Box size={17}/>} label="No catálogo" value={count ?? 0} note="Total de produtos cadastrados" color="bg-[#e8e0ff] text-[#5b3cc4]"/>
      <Metric icon={<CheckCircle2 size={17}/>} label="Publicados nesta página" value={activeCount} note="Visíveis para os clientes" color="bg-[#eff5d4] text-[#536512]"/>
      <Metric icon={<Clock3 size={17}/>} label="Rascunhos nesta página" value={draftCount} note={`${categoryList.filter(category => category.is_active).length} categorias ativas`} color="bg-[#fff0ed] text-[#a74438]"/>
    </section>

    <div className="mb-6"><CategoryManager categories={categoryList}/></div>

    <section id="novo-produto" className="mb-7 scroll-mt-6 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7"><div className="mb-5 flex items-start gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#f1ecff] text-[#5b3cc4]"><Plus size={19}/></span><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ff7867]">Cadastro</p><h2 className="display mt-1 text-2xl font-bold">Novo produto</h2><p className="mt-1 text-xs text-[#817a8d]">Os campos estão separados por etapa para facilitar a publicação.</p></div></div><ProductForm categories={activeCategories}/></section>

    <section className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ff7867]">Gestão de catálogo</p><h2 className="display mt-1 text-2xl font-bold">Produtos cadastrados</h2><p className="mt-1 text-xs text-[#918b9c]">{count ?? 0} itens · página {page} de {Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))}</p></div><span className="inline-flex items-center gap-1.5 text-[10px] text-[#817a8d]"><Tags size={13}/>{categoryList.length} categorias</span></div>
      {!error && rows.length === 0 && <div className="rounded-2xl bg-[#f7f4fb] p-7 text-center"><Box size={22} className="mx-auto text-[#a699c8]"/><h3 className="display mt-3 text-lg font-bold">Seu catálogo começa aqui</h3><p className="mt-1 text-xs text-[#817a8d]">Cadastre um produto acima para montar sua vitrine.</p></div>}
      {rows.length > 0 && <div className="space-y-3">{rows.map(rawProduct => {
        const specs = Array.isArray(rawProduct.product_specs) ? rawProduct.product_specs[0] : rawProduct.product_specs;
        const product = { ...rawProduct, ...(specs ?? {}) };
        return <details key={product.id} className="group rounded-2xl border border-[#eee8f4] bg-white open:shadow-sm"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 p-4 sm:p-5"><div className="flex min-w-0 items-center gap-3"><ProductArt art={product.display_art ?? "orb"} color={product.display_color ?? "#d8f16a"} className="h-12 w-12 shrink-0 rounded-xl"/><div className="min-w-0"><p className="truncate text-sm font-bold">{product.name}<span className="ml-2 text-[10px] font-medium text-[#918b9c]">{product.sku}</span></p><p className="mt-1 truncate text-[10px] text-[#817a8d]">{product.categories?.name ?? "Sem categoria"} · /{product.slug} · {product.stock_quantity ?? 0} em estoque</p></div></div><div className="ml-auto flex items-center gap-3"><span className="text-sm font-bold text-[#5b3cc4]">{(product.price_cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span><Status value={product.status}/><ArrowDown size={15} className="text-[#918b9c] transition group-open:rotate-180"/></div></summary><div className="border-t border-[#eee8f4] bg-[#fdfcff] p-4 sm:p-5"><ProductForm initial={product} categories={categoryList} compact/></div></details>;
      })}</div>}
      {(count ?? 0) > PAGE_SIZE && <nav aria-label="Paginação de produtos" className="mt-6 flex items-center justify-between border-t border-[#eee8f4] pt-4 text-sm"><Link aria-disabled={page <= 1} className={`rounded-lg px-3 py-2 font-semibold ${page <= 1 ? "pointer-events-none text-[#b8b2c1]" : "text-[#5b3cc4] hover:bg-[#f1ecff]"}`} href={`/admin/products?page=${page - 1}`}><span className="inline-flex items-center gap-1"><ChevronLeft size={14}/> Anterior</span></Link><span className="text-xs text-[#817a8d]">{page} / {Math.ceil((count ?? 0) / PAGE_SIZE)}</span><Link aria-disabled={page >= Math.ceil((count ?? 0) / PAGE_SIZE)} className={`rounded-lg px-3 py-2 font-semibold ${page >= Math.ceil((count ?? 0) / PAGE_SIZE) ? "pointer-events-none text-[#b8b2c1]" : "text-[#5b3cc4] hover:bg-[#f1ecff]"}`} href={`/admin/products?page=${page + 1}`}><span className="inline-flex items-center gap-1">Próxima <ChevronRight size={14}/></span></Link></nav>}
    </section>
  </>;
}

function Metric({ icon, label, value, note, color }: { icon: React.ReactNode; label: string; value: number; note: string; color: string }) { return <article className="flex items-center gap-3 rounded-2xl border border-[#ebe5f3] bg-[#fffdf8] p-4"><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${color}`}>{icon}</div><div className="min-w-0"><p className="text-[10px] text-[#817a8d]">{label}</p><p className="display text-2xl font-bold leading-tight">{value}</p><p className="truncate text-[9px] text-[#a19baa]">{note}</p></div></article>; }
function Status({ value }: { value?: string }) { const labels: Record<string, string> = { active: "Publicado", draft: "Rascunho", archived: "Arquivado" }; const colors: Record<string, string> = { active: "bg-[#eff5d4] text-[#536512]", draft: "bg-[#fff0ed] text-[#a74438]", archived: "bg-[#efedf2] text-[#767080]" }; return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[9px] font-bold ${colors[value ?? ""] ?? "bg-[#efedf2] text-[#767080]"}`}>{labels[value ?? ""] ?? value}</span>; }
