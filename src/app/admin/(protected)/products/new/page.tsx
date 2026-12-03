import Link from "next/link";
import { ArrowLeft, PackagePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "../product-form";
import type { AdminCategory } from "@/components/admin/category-manager";

export default async function NewAdminProductPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id,name,slug,is_active").eq("is_active", true).order("name");
  const categories = (data ?? []) as AdminCategory[];
  return <>
    <Link href="/admin/products" className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-[#817a8d] hover:text-[#5b3cc4]"><ArrowLeft size={14}/> Voltar à lista</Link>
    <header className="mb-7 flex items-start gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8e0ff] text-[#5b3cc4]"><PackagePlus size={20}/></span><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Catálogo da loja</p><h1 className="display mt-1 text-4xl font-bold">Novo produto</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#817a8d]">Preencha os dados do produto. Você pode salvar como rascunho e publicar quando estiver pronto.</p></div></header>
    {error && <div className="mb-5 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar as categorias. Você pode cadastrar o produto sem categoria e conferir a migration do Supabase.</div>}
    {categories.length === 0 && !error && <div className="mb-5 rounded-2xl bg-[#fff7e7] p-4 text-xs text-[#786544]">Ainda não há categorias ativas. <Link href="/admin/categories" className="font-bold underline">Gerenciar categorias</Link> ou continue sem categoria.</div>}
    <div className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-4 sm:p-7"><ProductForm categories={categories}/></div>
  </>;
}
