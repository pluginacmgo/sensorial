import Link from "next/link";
import { ArrowRight, Boxes, Factory, PackageCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboard() {
  let productsCount: number | null = null;
  let jobsCount: number | null = null;
  let ordersCount: number | null = null;
  let databaseReady = false;
  let recentJobsError = true;
  let recentJobs: RecentJob[] = [];
  try {
    const supabase = await createClient();
    const [productsResult, jobsResult, ordersResult, recentJobsResult] = await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }),
      supabase.from("production_jobs").select("id", { count: "exact", head: true }).in("status", ["queued", "printing", "quality_check", "packing"]),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "paid"),
      supabase.from("production_jobs").select("id,status,progress,quantity,created_at,products(name,sku),printers(name)").order("created_at", { ascending: false }).limit(5),
    ]);
    databaseReady = !productsResult.error && !jobsResult.error && !ordersResult.error;
    productsCount = productsResult.count;
    jobsCount = jobsResult.count;
    ordersCount = ordersResult.count;
    recentJobsError = Boolean(recentJobsResult.error);
    recentJobs = (recentJobsResult.data ?? []) as unknown as RecentJob[];
  } catch (error) {
    console.error("[admin] Falha ao carregar o painel:", error);
  }

  return <>
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Sensorial · operação</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Visão geral</h1><p className="mt-2 text-sm text-[#817a8d]">Um retrato rápido da loja e da produção.</p></div><span className="w-fit rounded-full bg-[#ddf46a] px-3 py-1.5 text-[11px] font-bold text-[#29233e]">{databaseReady ? "Supabase conectado" : "Configure o Supabase"}</span></header>

    {!databaseReady && <div className="mb-6 rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm leading-6 text-[#81453c]">Não consegui carregar as tabelas administrativas. Confira as variáveis do Supabase e aplique a migration em <code>supabase/migrations</code>.</div>}

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Metric icon={<Boxes size={19}/>} label="Produtos cadastrados" value={productsCount ?? "—"} note="Inclui rascunhos e publicados" color="bg-[#e8e0ff] text-[#5b3cc4]"/>
      <Metric icon={<Factory size={19}/>} label="Ordens em andamento" value={jobsCount ?? "—"} note="Fila, impressão e acabamento" color="bg-[#ffe1d7] text-[#d35443]"/>
      <Metric icon={<PackageCheck size={19}/>} label="Pedidos pagos" value={ordersCount ?? "—"} note="Confirmados no financeiro" color="bg-[#e6f397] text-[#596c08]"/>
    </section>

    <section className="mt-8 rounded-[24px] border border-[#ebe5f3] bg-[#fffdf8] p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3"><div><h2 className="display text-xl font-bold">Fila de produção</h2><p className="mt-1 text-xs text-[#918b9c]">Ordens atualizadas recentemente</p></div><Link href="/admin/producao" className="inline-flex items-center gap-1 text-xs font-bold text-[#5b3cc4]">Abrir produção <ArrowRight size={14}/></Link></div>
      {recentJobsError ? <p className="mt-6 rounded-xl bg-[#f6f3ff] p-4 text-sm text-[#817a8d]">A tabela de produção ainda não está disponível. Aplique a migration do Supabase para ativá-la.</p> : recentJobs.length === 0 ? <div className="mt-6 rounded-2xl bg-[#f6f3ff] px-5 py-8 text-center"><p className="display text-lg font-bold">A fila está vazia por enquanto.</p><p className="mt-2 text-xs text-[#817a8d]">Quando criar ordens de fabricação, elas aparecem aqui.</p></div> : <div className="mt-5 divide-y divide-[#eee8f4]">{recentJobs.map(job => <div key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-semibold">{job.products?.name || "Produto removido"} <span className="text-xs font-normal text-[#918b9c]">· {job.products?.sku || "sem SKU"}</span></p><p className="mt-1 text-xs text-[#817a8d]">{job.printers?.name || "Impressora não atribuída"} · {job.quantity} un. · {job.progress}%</p></div><span className="rounded-full bg-[#f1ecff] px-3 py-1 text-[10px] font-bold capitalize text-[#5b3cc4]">{job.status.replaceAll("_", " ")}</span></div>)}</div>}
    </section>
  </>;
}

type RecentJob = { id: string; status: string; progress: number; quantity: number; products: { name: string; sku: string } | null; printers: { name: string } | null };

function Metric({ icon, label, value, note, color }: { icon: React.ReactNode; label: string; value: string | number; note: string; color: string }) {
  return <article className="rounded-[22px] border border-[#ebe5f3] bg-[#fffdf8] p-5"><div className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}>{icon}</div><p className="mt-5 text-xs font-semibold text-[#817a8d]">{label}</p><p className="display mt-1 text-4xl font-bold">{value}</p><p className="mt-2 text-[11px] text-[#9992a4]">{note}</p></article>;
}
