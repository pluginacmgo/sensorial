import { StorefrontHeader } from "@/components/storefront-header";
import { CustomerAccount } from "@/components/customer-account";

type AccountPageProps = { searchParams: Promise<{ next?: string }> };

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams;
  const nextPath = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/conta";
  return <main className="min-h-screen bg-[#fff9ed]"><StorefrontHeader/><section className="mx-auto max-w-[720px] px-5 py-10 sm:px-9 sm:py-16"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Sua Sensorial</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Minha conta<span className="text-[#ff7867]">.</span></h1><p className="mt-3 text-sm leading-6 text-[#817a8d]">Entre com um link enviado ao seu e-mail para acessar seus cartões tokenizados.</p><CustomerAccount nextPath={nextPath}/></section></main>;
}
