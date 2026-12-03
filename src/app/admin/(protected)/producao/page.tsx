import { createClient } from "@/lib/supabase/server";
import { ProductionBoard, type Job } from "./production-board";

export default async function AdminProductionPage() {
  const supabase = await createClient();
  const [{ data: jobs, error }, { data: products }] = await Promise.all([
    supabase.from("production_jobs").select("id,quantity,status,progress,notes,created_at,products(name,sku),printers(name)").order("created_at", { ascending: false }).limit(100),
    supabase.from("products").select("id,name,sku").in("status", ["active", "draft"]).order("name"),
  ]);
  type RawJob = Omit<Job, "products" | "printers"> & { products: Job["products"] | NonNullable<Job["products"]>[]; printers: Job["printers"] | NonNullable<Job["printers"]>[] };
  const normalizedJobs = ((jobs ?? []) as unknown as RawJob[]).map(job => ({
    ...job,
    products: Array.isArray(job.products) ? job.products[0] ?? null : job.products,
    printers: Array.isArray(job.printers) ? job.printers[0] ?? null : job.printers,
  })) as Job[];

  return <>
    <header className="mb-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Operação</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Produção</h1><p className="mt-2 text-sm text-[#817a8d]">Crie ordens e atualize o andamento das impressões.</p></header>
    {error ? <div className="rounded-2xl border border-[#f4c8bc] bg-[#fff0ed] p-4 text-sm text-[#81453c]">Não consegui carregar a fila. Confira se a migration inicial foi aplicada no Supabase.</div> : <ProductionBoard jobs={normalizedJobs} products={products ?? []}/>}
  </>;
}
