import { ArrowRight, Heart } from "lucide-react";
import { HeroCarousel } from "@/components/hero-carousel";
import { ProductGrid } from "@/components/product-grid";
import { StorefrontHeader } from "@/components/storefront-header";
import { getStorefrontProducts } from "@/lib/storefront/catalog";

export default async function Home() {
  const products = await getStorefrontProducts();
  return <main>
    <div className="bg-[#ddf46a] px-4 py-2 text-center text-xs font-semibold tracking-[.12em] text-[#29233e] sm:text-sm">FEITO COM CALMA, IMPRESSO PARA VOCÊ <span className="mx-2 text-[#29233e]/40">·</span> FRETE GRÁTIS A PARTIR DE R$ 180</div>
    <StorefrontHeader />
    <HeroCarousel />

    <section id="sobre" className="border-y border-[#eee3d2] bg-[#e8e0ff]">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-6 px-5 py-8 sm:grid-cols-3 sm:px-9 sm:py-9">
        {[{n:"01",t:"Toque que acolhe",d:"Texturas e movimentos para explorar sem pressa."},{n:"02",t:"Feito para você",d:"Cada peça ganha forma quando você escolhe."},{n:"03",t:"Produção consciente",d:"Imprimimos sob demanda, com menos excessos."}].map(item => <div key={item.n} className="flex gap-4"><span className="display pt-0.5 text-xs text-[#ff7867]">{item.n}</span><div><h3 className="text-sm font-semibold">{item.t}</h3><p className="mt-1.5 text-xs leading-5 text-[#83877d]">{item.d}</p></div></div>)}
      </div>
    </section>

    <section id="colecao" className="mx-auto max-w-[1320px] px-5 py-16 sm:px-9 sm:py-24">
      <div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-[#ff7867]">A coleção sensorial</p><h2 className="display mt-3 text-[44px] font-semibold sm:text-[60px]">Escolha seu sentir.</h2><p className="mt-3 text-sm text-[#777e73]">Encontre a peça que combina com o seu momento.</p></div>
      <ProductGrid products={products}/>
    </section>

    <section id="feito" className="bg-[#5b3cc4] text-[#fff9ed]"><div className="mx-auto grid max-w-[1320px] gap-10 px-5 py-14 sm:px-9 sm:py-20 lg:grid-cols-[1fr_1fr] lg:items-center"><div><p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#c6d4bd]">Da ideia à sua mão</p><h2 className="display mt-4 max-w-[500px] text-[48px] font-semibold leading-[1.05] sm:text-[56px]">Tecnologia com um lado mais humano.</h2></div><div className="max-w-[430px]"><p className="text-sm leading-7 text-white/75">Cada peça nasce de uma ideia simples: criar algo gostoso de tocar. Desenhamos, imprimimos em 3D e finalizamos uma a uma, no nosso pequeno estúdio.</p><a href="#sobre" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">Conheça nosso jeito de fazer <ArrowRight size={15}/></a><div className="mt-8 flex gap-8 border-t border-white/20 pt-6">{[{v:"3D",l:"impresso com cuidado"},{v:"∞",l:"jeitos de explorar"}].map(x=><div key={x.v}><span className="display text-2xl font-bold">{x.v}</span><span className="mt-1 block text-[10px] text-white/65">{x.l}</span></div>)}</div></div></div></section>

    <section className="mx-auto max-w-[1320px] px-5 py-14 text-center sm:px-9 sm:py-20"><div className="mx-auto max-w-[610px]"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#e1f16b] text-[#65805e]"><Heart size={19}/></div><h2 className="display mt-5 text-[32px] font-semibold sm:text-[42px]">Um pequeno convite à pausa.</h2><p className="mx-auto mt-3 max-w-[440px] text-sm leading-6 text-[#767080]">Escolha uma peça, encontre seu jeito de usar e deixe as mãos descobrirem o resto.</p><a href="#colecao" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#5b3cc4]">Ver a coleção <ArrowRight size={15}/></a></div></section>

    <footer className="border-t border-[#e7e6dc] bg-[#e8e0ff]"><div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-8 text-xs text-[#7d8378] sm:flex-row sm:items-center sm:justify-between sm:px-9"><a href="#inicio" className="display text-lg font-extrabold tracking-[-.075em] text-[#29233e]">sensorial<span className="text-[#ff7867]">.</span></a><p>Objetos para sentir, feitos com intenção.</p><p>© 2026 Sensorial Studio</p></div></footer>
  </main>;
}
