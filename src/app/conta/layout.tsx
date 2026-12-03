import { StorefrontHeader } from "@/components/storefront-header";

export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="min-h-screen bg-[#fff9ed]"><StorefrontHeader/><section className="mx-auto max-w-[1180px] px-5 py-8 sm:px-9 sm:py-12"><header className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Sua Sensorial</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Minha conta<span className="text-[#ff7867]">.</span></h1><p className="mt-3 text-sm leading-6 text-[#817a8d]">Acesse seus dados, compras e preferências pelas seções da conta.</p></header>{children}</section></main>;
}
