import Link from "next/link";
import { Boxes, ChartNoAxesCombined, Factory, LogOut, PackageSearch, Settings } from "lucide-react";
import { requireAdmin } from "@/lib/supabase/admin";
import { adminLogout } from "@/app/admin/actions";

const navItems = [
  { href: "/admin", label: "Visão geral", icon: ChartNoAxesCombined },
  { href: "/admin/products", label: "Produtos", icon: Boxes },
  { href: "/admin/producao", label: "Produção", icon: Factory },
  { href: "/admin/pedidos", label: "Pedidos", icon: PackageSearch },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { profile } = await requireAdmin();

  return <div className="min-h-screen bg-[#f6f3ff] text-[#29233e] lg:grid lg:grid-cols-[250px_1fr]">
    <aside className="border-b border-[#e7e0f1] bg-[#fffdf8] px-5 py-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r lg:px-6 lg:py-7">
      <Link href="/" className="display text-2xl font-extrabold tracking-[-.075em]">sensorial<span className="text-[#ff7867]">.</span></Link>
      <p className="mt-1 text-[10px] font-bold uppercase tracking-[.18em] text-[#9a91aa]">Painel administrativo</p>
      <nav className="mt-5 flex gap-2 overflow-x-auto lg:mt-10 lg:flex-col">{navItems.map(item => { const Icon = item.icon; return <Link key={item.href} href={item.href} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#716b80] transition hover:bg-[#f1ecff] hover:text-[#5b3cc4] lg:text-sm"><Icon size={17}/>{item.label}</Link>; })}</nav>
      <div className="mt-5 flex items-center justify-between border-t border-[#eee8f4] pt-4 lg:mt-auto"><div className="min-w-0"><p className="truncate text-xs font-semibold">{profile.full_name || "Administradora"}</p><p className="mt-0.5 text-[10px] text-[#918b9c]">Acesso de admin</p></div><form action={adminLogout}><button className="rounded-lg p-2 text-xs font-semibold text-[#7b718c] hover:bg-[#f1ecff]" title="Sair"><LogOut size={16}/><span className="sr-only">Sair do painel</span></button></form></div>
    </aside>
    <div className="min-w-0"><div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10">{children}</div></div>
  </div>;
}
