"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ChartNoAxesCombined, ChevronDown, Factory, PackagePlus, PackageSearch, Settings, Tags } from "lucide-react";
import { useState } from "react";

const secondary = [
  { href: "/admin/products", label: "Lista de produtos", icon: Boxes, exact: true },
  { href: "/admin/products/new", label: "Cadastrar produto", icon: PackagePlus, exact: true },
  { href: "/admin/categories", label: "Categorias", icon: Tags, exact: true },
];
const simple = [
  { href: "/admin", label: "Visão geral", icon: ChartNoAxesCombined },
  { href: "/admin/producao", label: "Produção", icon: Factory },
  { href: "/admin/pedidos", label: "Pedidos", icon: PackageSearch },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export function AdminNavigation() {
  const pathname = usePathname();
  const catalogActive = pathname.startsWith("/admin/products") || pathname.startsWith("/admin/categories");
  const [open, setOpen] = useState(catalogActive);
  return <nav aria-label="Navegação administrativa" className="mt-5 flex flex-col gap-1.5 lg:mt-10">
    {simple.slice(0, 1).map(item => <NavLink key={item.href} {...item} active={pathname === item.href}/>)}
    <section>
      <button type="button" aria-expanded={open} aria-controls="admin-catalog-links" onClick={() => setOpen(value => !value)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition hover:bg-[#f1ecff] hover:text-[#5b3cc4] lg:text-sm ${catalogActive ? "bg-[#f1ecff] text-[#5b3cc4]" : "text-[#716b80]"}`}>
        <Boxes size={17}/><span className="flex-1">Produtos</span><ChevronDown size={15} className={`transition-transform duration-300 ease-out ${open ? "rotate-180" : "rotate-0"}`}/>
      </button>
      <div id="admin-catalog-links" aria-hidden={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="ml-5 mt-1 space-y-1 border-l border-[#e7e0f1] py-1 pl-3">
            {secondary.map(item => { const active = item.href === "/admin/products" ? pathname === item.href : pathname.startsWith(item.href); const Icon = item.icon; return <Link key={item.href} href={item.href} tabIndex={open ? 0 : -1} aria-current={active ? "page" : undefined} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold transition hover:bg-[#f1ecff] hover:text-[#5b3cc4] lg:text-xs ${active ? "bg-[#f1ecff] text-[#5b3cc4]" : "text-[#817a8d]"}`}><Icon size={14}/>{item.label}</Link>; })}
          </div>
        </div>
      </div>
    </section>
    {simple.slice(1).map(item => <NavLink key={item.href} {...item} active={pathname.startsWith(item.href)}/>)}
  </nav>;
}

function NavLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Boxes; active: boolean }) {
  return <Link href={href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition hover:bg-[#f1ecff] hover:text-[#5b3cc4] lg:text-sm ${active ? "bg-[#f1ecff] text-[#5b3cc4]" : "text-[#716b80]"}`}><Icon size={17}/>{label}</Link>;
}
