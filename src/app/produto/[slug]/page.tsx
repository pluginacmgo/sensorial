import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Box, Heart, PackageCheck, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { formatPrice } from "@/data/products";
import { ProductArt } from "@/components/product-art";
import { ProductDetailPurchase } from "@/components/product-detail-purchase";
import { InstallmentEstimate } from "@/components/installment-estimate";
import { getStorefrontProducts } from "@/lib/storefront/catalog";
import { StorefrontHeader } from "@/components/storefront-header";

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const products = await getStorefrontProducts();
  const product = products.find(item => item.id === slug);
  if (!product) return { title: "Produto não encontrado | Sensorial" };
  return {
    title: `${product.name} | Sensorial`,
    description: `${product.description} Objeto sensorial impresso em 3D por ${formatPrice(product.price)}.`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const products = await getStorefrontProducts();
  const product = products.find(item => item.id === slug);
  if (!product) notFound();

  const related = products.filter(item => item.id !== product.id && item.category === product.category).slice(0, 2);

  return <main className="min-h-screen bg-[#fff9ed]">
    <div className="bg-[#ddf46a] px-4 py-2 text-center text-xs font-semibold tracking-[.12em] text-[#29233e] sm:text-sm">FEITO COM CALMA, IMPRESSO PARA VOCÊ <span className="mx-2 text-[#29233e]/40">·</span> FRETE GRÁTIS A PARTIR DE R$ 180</div>
    <StorefrontHeader />

    <div className="mx-auto max-w-[1320px] px-5 pb-16 pt-7 sm:px-9 sm:pb-24 sm:pt-10">
      <nav aria-label="Você está aqui" className="mb-7 flex items-center gap-2 text-xs text-[#817a8d]"><Link href="/" className="hover:text-[#5b3cc4]">Início</Link><span>/</span><Link href="/#colecao" className="hover:text-[#5b3cc4]">Coleção</Link><span>/</span><span className="font-semibold text-[#29233e]">{product.name}</span></nav>

      <section className="grid gap-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        <div className="relative overflow-hidden rounded-[30px] bg-white p-3 sm:rounded-[40px] sm:p-5">
          <ProductArt art={product.art} color={product.color} className="aspect-[1.08] w-full rounded-[24px] sm:rounded-[30px]"/>
          {product.label && <span className="absolute left-7 top-7 rounded-full bg-[#fff9ed] px-4 py-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#5b3cc4] sm:left-10 sm:top-10">{product.label}</span>}
          <div className="absolute bottom-7 right-7 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-[#5b3cc4] shadow-sm"><Heart size={19}/></div>
        </div>

        <div className="flex flex-col justify-center py-2 sm:py-6">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]"><Sparkles size={14}/>{product.category} · coleção Sensorial</p>
          <h1 className="display mt-4 text-5xl font-bold leading-[1.02] tracking-[-.04em] sm:text-7xl">{product.name}<span className="text-[#ff7867]">.</span></h1>
          <p className="mt-5 max-w-xl text-lg leading-7 text-[#6f687c] sm:text-xl sm:leading-8">{product.description} Uma peça tátil para acompanhar suas pausas, curiosidades e pequenos momentos de foco.</p>
          <p className="display mt-7 text-3xl font-bold text-[#5b3cc4] sm:text-4xl">{formatPrice(product.price)}</p>
          <p className="mt-1 text-xs text-[#817a8d]">Preço por unidade · feito sob demanda</p>
          <InstallmentEstimate price={product.price}/>
          <div className="my-7 h-px bg-[#e9e1d5]"/>
          <ProductDetailPurchase product={product}/>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 text-[11px] font-medium text-[#777084]"><span className="inline-flex items-center gap-2"><PackageCheck size={15} className="text-[#5b3cc4]"/>Produzido com cuidado</span><span className="inline-flex items-center gap-2"><Box size={15} className="text-[#5b3cc4]"/>Impressão 3D sob demanda</span></div>
        </div>
      </section>

      <section className="mt-14 grid gap-4 rounded-[28px] bg-[#e8e0ff] p-6 sm:mt-20 sm:grid-cols-3 sm:gap-8 sm:p-10">
        {[{ n: "01", title: "Explore no seu ritmo", body: "Uma forma simples de ocupar as mãos e descobrir novas sensações." }, { n: "02", title: "Leve com você", body: "Formato pensado para estar por perto na mesa, na bolsa ou no seu cantinho." }, { n: "03", title: "Feito especialmente", body: "Cada unidade é impressa sob demanda no nosso estúdio." }].map(item => <article key={item.n} className="flex gap-4 border-b border-[#d9d0ed] pb-4 last:border-0 last:pb-0 sm:block sm:border-0 sm:pb-0"><span className="display text-sm font-bold text-[#ff7867]">{item.n}</span><div><h2 className="display text-lg font-bold sm:mt-4 sm:text-xl">{item.title}</h2><p className="mt-1 text-sm leading-6 text-[#6f687c]">{item.body}</p></div></article>)}
      </section>

      {related.length > 0 && <section className="mt-14 sm:mt-20"><div className="mb-6 flex items-end justify-between gap-4"><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#ff7867]">Continue explorando</p><h2 className="display mt-2 text-3xl font-bold sm:text-4xl">Mais para sentir.</h2></div><Link href="/#colecao" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#5b3cc4]">Coleção completa <ArrowRight size={14}/></Link></div><div className="grid grid-cols-2 gap-4 sm:gap-6">{related.map(item => <Link key={item.id} href={`/produto/${item.id}`} className="group rounded-[24px] bg-white p-3 transition hover:-translate-y-1 hover:shadow-lg sm:rounded-[30px] sm:p-4"><ProductArt art={item.art} color={item.color} className="aspect-[1.2] w-full rounded-[18px] sm:rounded-[22px]"/><div className="flex items-start justify-between gap-3 px-1 pb-1 pt-4"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#ff7867]">{item.category}</p><h3 className="display mt-1 text-lg font-bold group-hover:text-[#5b3cc4] sm:text-2xl">{item.name}</h3></div><span className="pt-1 text-xs font-semibold sm:text-sm">{formatPrice(item.price)}</span></div></Link>)}</div></section>}

      <Link href="/#colecao" className="mt-12 inline-flex items-center gap-2 text-sm font-semibold text-[#5b3cc4]"><ArrowLeft size={15}/> Voltar para a coleção</Link>
    </div>

    <footer className="border-t border-[#eee3d2] bg-[#e8e0ff]"><div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-7 text-xs text-[#7d7488] sm:flex-row sm:items-center sm:justify-between sm:px-9"><Link href="/" className="display text-lg font-extrabold tracking-[-.075em] text-[#29233e]">sensorial<span className="text-[#ff7867]">.</span></Link><p>Objetos para sentir, feitos com intenção.</p><p>© 2026 Sensorial Studio</p></div></footer>
  </main>;
}
