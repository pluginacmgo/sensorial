"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Factory, Plus, Save } from "lucide-react";

type ProductOption = { id: string; name: string; sku: string };
export type Job = { id: string; quantity: number; status: string; progress: number; notes: string | null; created_at: string; products: { name: string; sku: string } | null; printers: { name: string } | null };
const statusLabels: Record<string, string> = { queued: "Na fila", printing: "Imprimindo", quality_check: "Controle de qualidade", packing: "Embalagem", completed: "Concluída", cancelled: "Cancelada" };

export function ProductionBoard({ jobs, products }: { jobs: Job[]; products: ProductOption[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPending(true); setMessage(""); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/admin/production", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: String(form.get("product_id") || "") || null, quantity: Number(form.get("quantity")), notes: String(form.get("notes") || "") || null }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Não foi possível criar a ordem.");
      setMessage("Ordem adicionada à fila."); formElement.reset(); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Erro inesperado."); }
    finally { setPending(false); }
  }

  async function updateJob(id: string, form: FormData) {
    setPending(true); setMessage(""); setError("");
    try {
      const response = await fetch(`/api/admin/production/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: String(form.get("status")), progress: Number(form.get("progress")) }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Não foi possível atualizar a ordem.");
      setMessage("Ordem atualizada."); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Erro inesperado."); }
    finally { setPending(false); }
  }

  return <>
    <form onSubmit={createJob} className="mb-8 grid gap-4 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:grid-cols-[1fr_130px_1fr_auto] sm:items-end sm:p-6">
      <label className="text-xs font-semibold text-[#514b60]">Produto<select name="product_id" required className="admin-input"><option value="">Selecione um produto</option>{products.map(product => <option key={product.id} value={product.id}>{product.name} · {product.sku}</option>)}</select></label>
      <label className="text-xs font-semibold text-[#514b60]">Quantidade<input name="quantity" type="number" min="1" max="10000" defaultValue="1" required className="admin-input"/></label>
      <label className="text-xs font-semibold text-[#514b60]">Observação<input name="notes" maxLength={1000} className="admin-input" placeholder="Ex.: cor sálvia"/></label>
      <button disabled={pending} className="flex h-[42px] items-center justify-center gap-2 rounded-xl bg-[#5b3cc4] px-5 text-xs font-bold text-white hover:bg-[#462b9f] disabled:opacity-60"><Plus size={15}/> Criar ordem</button>
    </form>
    {(message || error) && <p role={error ? "alert" : "status"} className={`mb-5 rounded-xl px-4 py-3 text-xs ${error ? "bg-[#fff0ed] text-[#a74438]" : "bg-[#eff5d4] text-[#536512]"}`}>{error || message}</p>}
    {jobs.length === 0 ? <div className="rounded-[24px] bg-[#fffdf8] px-6 py-12 text-center"><Factory size={25} className="mx-auto text-[#a699c8]"/><h2 className="display mt-4 text-xl font-bold">Nenhuma ordem na fila</h2><p className="mt-2 text-xs text-[#817a8d]">Crie uma ordem acima para começar a acompanhar a produção.</p></div> : <div className="space-y-4">{jobs.map(job => <article key={job.id} className="rounded-[22px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold">{job.products?.name ?? "Produto removido"} <span className="ml-1 text-xs font-medium text-[#918b9c]">{job.products?.sku}</span></h2><p className="mt-1 text-xs text-[#817a8d]">{job.quantity} unidades{job.printers?.name ? ` · ${job.printers.name}` : " · Impressora não atribuída"}{job.notes ? ` · ${job.notes}` : ""}</p></div><span className="rounded-full bg-[#e8e0ff] px-3 py-1.5 text-[10px] font-bold text-[#5b3cc4]">{statusLabels[job.status] ?? job.status}</span></div>
      <div className="mt-5"><div className="mb-2 flex justify-between text-[10px] font-semibold text-[#817a8d]"><span>Progresso</span><span>{job.progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#eee9f6]"><div className="h-full rounded-full bg-[#ff7867] transition-all" style={{ width: `${job.progress}%` }}/></div></div>
      <form action={form => updateJob(job.id, form)} className="mt-5 grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end"><label className="text-[10px] font-bold text-[#817a8d]">Status<select name="status" defaultValue={job.status} className="admin-input"><option value="queued">Na fila</option><option value="printing">Imprimindo</option><option value="quality_check">Controle de qualidade</option><option value="packing">Embalagem</option><option value="completed">Concluída</option><option value="cancelled">Cancelada</option></select></label><label className="text-[10px] font-bold text-[#817a8d]">Progresso (%)<input type="number" name="progress" min="0" max="100" defaultValue={job.progress} className="admin-input"/></label><button disabled={pending} className="flex h-[42px] items-center justify-center gap-2 rounded-xl border border-[#ded6ec] px-4 text-xs font-bold text-[#5b3cc4] hover:bg-[#f1ecff] disabled:opacity-60"><Save size={14}/> Atualizar</button></form>
    </article>)}</div>}
  </>;
}
