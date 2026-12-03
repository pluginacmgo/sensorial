import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { HeaderSearch } from "@/components/header-search";
import { ProductArt } from "@/components/product-art";
import { formatPrice } from "@/data/products";
import { getStorefrontProducts } from "@/lib/storefront/catalog";

type SearchPageProps = { searchParams: Promise<{ q?: string | string[] }> };

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = Array.isArray(params.q) ? params.q[0] ?? "" : params.q ?? "";
  const term = normalize(query);
  const products = await getStorefrontProducts();
  const results = term
    ? products.filter(product => normalize(`${product.name} ${product.description} ${product.category}`).includes(term))
    : [];

  return <main className="min-h-screen bg-[#fff9ed]">
    <div className="bg-[#ddf46a] px-4 py-2 text-center text-xs font-semibold tracking-[.12em] text-[#29233e] sm:text-sm">FEITO COM CALMA, IMPRESSO PARA VOCÊ <span className="mx-2 text-[#29233e]/40">·</span> FRETE GRÁTIS A PARTIR DE R$ 180</div>
    <header className="sticky top-0 z-30 border-b border-[#eee3d2] bg-[#fff9ed]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[74px] max-w-[1320px] items-center gap-4 px-5 sm:gap-8 sm:px-9">
        <Link href="/" className="display shrink-0 text-[25px] font-extrabold tracking-[-.075em]">sensorial<span className="text-[#ff7867]">.</span></Link>
        <div className="min-w-0 flex-1"><HeaderSearch /></div>
        <Link href="/#colecao" className="hidden shrink-0 text-sm font-semibold text-[#5b3cc4] sm:block">Loja</Link>
      </div>
    </header>

    <section className="mx-auto max-w-[1320px] px-5 py-10 sm:px-9 sm:py-16">
      <Link href="/#colecao" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-[#7b718c] transition hover:text-[#5b3cc4]"><ArrowLeft size={15}/> Voltar à loja</Link>
      <div className="mb-8 sm:mb-10">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#ff7867]"><Sparkles size={14}/> Busca na coleção</div>
        {query ? <><h1 className="display text-4xl font-bold sm:text-6xl">Resultados para <span className="text-[#5b3cc4]">“{query}”</span></h1><p className="mt-3 text-sm text-[#767080] sm:text-base">{results.length} {results.length === 1 ? "produto encontrado" : "produtos encontrados"}</p></> : <><h1 className="display text-4xl font-bold sm:text-6xl">O que você quer sentir?</h1><p className="mt-3 text-sm text-[#767080] sm:text-base">Busque pelo nome, textura ou tipo de movimento.</p></>}
      </div>

      {results.length > 0 ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">{results.map(product => <article key={product.id} className="group"><Link href={`/produto/${product.id}`} aria-label={`Ver ${product.name}`}><ProductArt art={product.art} color={product.color} className="aspect-[.94] w-full rounded-[24px] transition duration-500 group-hover:rounded-[34px] sm:rounded-[30px]"/></Link><div className="mt-4 flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#ff7867]">{product.category}</p><Link href={`/produto/${product.id}`} className="display mt-1 block text-lg font-bold hover:text-[#5b3cc4] sm:text-2xl">{product.name}</Link><p className="mt-1 hidden text-sm text-[#767080] sm:block">{product.description}</p></div><span className="whitespace-nowrap pt-1 text-sm font-bold text-[#5b3cc4] sm:text-base">{formatPrice(product.price)}</span></div><Link href={`/produto/${product.id}`} className="mt-4 flex h-10 items-center justify-center rounded-full border border-[#d4c7b8] text-xs font-semibold transition hover:border-[#5b3cc4] hover:bg-[#5b3cc4] hover:text-white">Conhecer produto</Link></article>)}</div> : <div className="rounded-[28px] bg-[#e8e0ff] px-6 py-12 text-center sm:px-12 sm:py-16"><div className="display text-5xl">✳</div><h2 className="display mt-4 text-2xl font-bold sm:text-3xl">{query ? "Ainda não encontramos essa peça." : "Comece sua busca por aqui."}</h2><p className="mx-auto mt-3 max-w-[430px] text-sm leading-6 text-[#686179]">{query ? "Tente outro nome ou busque por movimento e texturas." : "Use a barra acima para descobrir os objetos sensoriais da coleção."}</p><Link href="/#colecao" className="mt-6 inline-flex items-center justify-center rounded-full bg-[#5b3cc4] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#462b9f]">Explorar coleção</Link></div>}
    </section>
    <footer className="border-t border-[#eee3d2] bg-[#e8e0ff]"><div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-7 text-xs text-[#7d7488] sm:flex-row sm:items-center sm:justify-between sm:px-9"><Link href="/" className="display text-lg font-extrabold tracking-[-.075em] text-[#29233e]">sensorial<span className="text-[#ff7867]">.</span></Link><p>Objetos para sentir, feitos com intenção.</p><p>© 2026 Sensorial Studio</p></div></footer>
  </main>;
}
