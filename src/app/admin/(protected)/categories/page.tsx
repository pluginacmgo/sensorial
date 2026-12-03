import Link from "next/link";
import { ArrowLeft, Tags } from "lucide-react";
import { CategoryManager, type AdminCategory } from "@/components/admin/category-manager";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id,name,slug,is_active").order("name");
  const categories = (data ?? []) as AdminCategory[];
  return <>
    <Link href="/admin/products" className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-[#817a8d] hover:text-[#5b3cc4]"><ArrowLeft size={14}/> Voltar aos produtos</Link>
    <header className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Catálogo da loja</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Categorias</h1><p className="mt-2 max-w-xl text-sm leading-6 text-[#817a8d]">Organize a vitrine e ajude clientes a encontrar os produtos por coleção.</p></header>
    {error ? <div className="rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar as categorias. Confira as variáveis e migrations do Supabase.</div> : <CategoryManager categories={categories}/>}
    <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#f1ecff] p-4 text-xs leading-5 text-[#65568a]"><Tags size={16} className="mt-0.5 shrink-0"/><p>Ao desativar uma categoria, ela deixa de aparecer para novos cadastros e na vitrine. Os produtos existentes continuam associados a ela.</p></div>
  </>;
}
