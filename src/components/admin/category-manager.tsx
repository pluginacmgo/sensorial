"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FolderPlus, Pencil, Power, Save, X } from "lucide-react";

export type AdminCategory = { id: string; name: string; slug: string; is_active: boolean };

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [name, setName] = useState(""); const [slug, setSlug] = useState(""); const [slugEdited, setSlugEdited] = useState(false);
  const [editing, setEditing] = useState<string | null>(null); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);

  async function request(url: string, method: "POST" | "PATCH", payload: object) {
    const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Não foi possível salvar a categoria.");
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await request("/api/admin/categories", "POST", { name: name.trim(), slug: slugify(slug || name) });
      setName(""); setSlug(""); setSlugEdited(false); setMessage("Categoria criada."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Falha ao criar categoria."); }
    finally { setBusy(false); }
  }

  async function update(category: AdminCategory, next: Partial<AdminCategory>) {
    setBusy(true); setError(""); setMessage("");
    try {
      await request(`/api/admin/categories/${category.id}`, "PATCH", { ...category, ...next });
      setEditing(null); setMessage("Categoria atualizada."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Falha ao atualizar categoria."); }
    finally { setBusy(false); }
  }

  return <section id="categorias" className="rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#ff7867]">Organização da loja</p><h2 className="display mt-1 text-2xl font-bold">Categorias</h2><p className="mt-1 text-xs leading-5 text-[#817a8d]">Agrupe peças para organizar a vitrine e facilitar a descoberta.</p></div><span className="rounded-full bg-[#f1ecff] px-3 py-1.5 text-[10px] font-bold text-[#5b3cc4]">{categories.filter(category => category.is_active).length} ativas</span></div>
    <form onSubmit={create} className="mt-5 grid gap-3 rounded-2xl bg-[#f7f4fb] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><label className="text-[11px] font-semibold">Nome da categoria<input required minLength={2} maxLength={60} value={name} onChange={event => { setName(event.target.value); if (!slugEdited) setSlug(slugify(event.target.value)); }} className="admin-input" placeholder="Ex.: Movimento"/></label><label className="text-[11px] font-semibold">Endereço na loja<input required minLength={2} maxLength={80} value={slug} onChange={event => { setSlug(event.target.value); setSlugEdited(true); }} className="admin-input" placeholder="movimento"/></label><button disabled={busy} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] px-5 text-xs font-bold text-white disabled:opacity-60"><FolderPlus size={15}/> Criar categoria</button></form>
    {(message || error) && <p role={error ? "alert" : "status"} className={`mt-3 rounded-xl px-3 py-2 text-xs ${error ? "bg-[#fff0ed] text-[#a74438]" : "bg-[#eff5d4] text-[#536512]"}`}>{error || message}</p>}
    <div className="mt-4 divide-y divide-[#eee8f4]">{categories.map(category => <div key={category.id} className="flex flex-wrap items-center gap-3 py-3">
      {editing === category.id ? <CategoryEdit key={`${category.id}-${category.name}-${category.slug}`} category={category} busy={busy} onCancel={() => setEditing(null)} onSave={next => void update(category, next)}/> : <><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{category.name}<span className="ml-2 text-[10px] font-normal text-[#918b9c]">/{category.slug}</span></p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${category.is_active ? "bg-[#eff5d4] text-[#536512]" : "bg-[#efedf2] text-[#767080]"}`}>{category.is_active ? "Ativa" : "Inativa"}</span><button type="button" onClick={() => setEditing(category.id)} className="grid h-9 w-9 place-items-center rounded-full text-[#5b3cc4] hover:bg-[#f1ecff]" aria-label={`Editar ${category.name}`}><Pencil size={14}/></button><button type="button" disabled={busy} onClick={() => void update(category, { is_active: !category.is_active })} className="grid h-9 w-9 place-items-center rounded-full text-[#817a8d] hover:bg-[#f1ecff] disabled:opacity-50" aria-label={category.is_active ? `Desativar ${category.name}` : `Ativar ${category.name}`}><Power size={14}/></button></>}
    </div>)}</div>
    {categories.length === 0 && <p className="mt-4 rounded-xl bg-[#f7f4fb] p-4 text-xs text-[#817a8d]">Crie uma categoria para começar a organizar seus produtos.</p>}
  </section>;
}

function CategoryEdit({ category, busy, onCancel, onSave }: { category: AdminCategory; busy: boolean; onCancel: () => void; onSave: (value: Partial<AdminCategory>) => void }) {
  const [name, setName] = useState(category.name); const [slug, setSlug] = useState(category.slug);
  return <form onSubmit={event => { event.preventDefault(); onSave({ name: name.trim(), slug: slugify(slug) }); }} className="grid w-full gap-2 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"><label className="text-[10px] font-semibold">Nome<input required value={name} onChange={event => setName(event.target.value)} className="admin-input"/></label><label className="text-[10px] font-semibold">Slug<input required value={slug} onChange={event => setSlug(event.target.value)} className="admin-input"/></label><button disabled={busy} className="flex h-10 items-center justify-center gap-2 rounded-full bg-[#5b3cc4] px-4 text-[11px] font-bold text-white disabled:opacity-60"><Save size={13}/> Salvar</button><button type="button" onClick={onCancel} className="grid h-10 w-10 place-items-center rounded-full border border-[#e4deec] text-[#817a8d]" aria-label="Cancelar edição"><X size={14}/></button></form>;
}
