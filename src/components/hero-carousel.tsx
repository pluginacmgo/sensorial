"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { ProductArt } from "@/components/product-art";

const banners = [
  { eyebrow: "Pequenos objetos, grandes pausas", title: <>Um respiro<br/>na palma <em className="not-italic text-[#ff7867]">da mão.</em></>, text: "Objetos sensoriais feitos em 3D para acompanhar seus momentos, do seu jeito e no seu ritmo.", art: "orb" as const, color: "#d8f16a", accent: "#e7dcff", badge: "feito para sentir ♡", cta: "Descobrir a coleção" },
  { eyebrow: "Texturas para explorar", title: <>Curiosidade<br/>que <em className="not-italic text-[#ff7867]">cabe aqui.</em></>, text: "Formas, relevos e detalhes pensados para suas mãos descobrirem novas sensações.", art: "flower" as const, color: "#ffc6b5", accent: "#ffe5a8", badge: "toque sem pressa", cta: "Explorar texturas" },
  { eyebrow: "Movimento no seu ritmo", title: <>Dê forma<br/>à sua <em className="not-italic text-[#ff7867]">pausa.</em></>, text: "Peças com movimento suave, impressas uma a uma para acompanhar seus intervalos.", art: "wave" as const, color: "#aee8f0", accent: "#f7d8ea", badge: "feito em 3D", cta: "Ver movimento" },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);
  const banner = banners[active];

  useEffect(() => {
    const timer = window.setInterval(() => setActive(current => (current + 1) % banners.length), 5500);
    return () => window.clearInterval(timer);
  }, []);

  function move(amount: number) {
    setActive(current => (current + amount + banners.length) % banners.length);
  }

  return <section id="inicio" aria-roledescription="carrossel" aria-label="Destaques da loja" className="relative overflow-hidden bg-[#fff4dd]">
    <div className="absolute -right-24 -top-36 h-[460px] w-[460px] rounded-full opacity-40 blur-[2px] transition-colors duration-700" style={{ background: banner.accent }}/>
    <div className="relative mx-auto grid min-h-[610px] max-w-[1320px] items-center gap-6 px-5 pb-16 pt-12 sm:px-9 sm:pb-20 sm:pt-14 lg:min-h-[660px] lg:grid-cols-[.92fr_1.08fr] lg:gap-4 lg:pb-24 lg:pt-16">
      <div key={`copy-${active}`} className="banner-fade-in relative z-10 max-w-[590px]">
        <div className="mb-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#5b3cc4] sm:text-xs"><Sparkles size={15}/> {banner.eyebrow}</div>
        <h1 className="display text-[58px] font-bold leading-[.98] sm:text-[78px] lg:text-[92px]">{banner.title}</h1>
        <p className="mt-6 max-w-[420px] text-[17px] leading-8 text-[#686179] sm:text-lg">{banner.text}</p>
        <div className="mt-8 flex flex-wrap items-center gap-5"><a href="#colecao" className="inline-flex h-12 items-center gap-3 rounded-full bg-[#5b3cc4] px-6 text-sm font-semibold text-white transition hover:bg-[#462b9f]">{banner.cta}<ArrowRight size={16}/></a><span className="text-sm font-medium text-[#767080]">A partir de R$ 29,90</span></div>
        <div className="mt-10 flex items-center gap-3 text-xs text-[#6e687a]"><div className="flex -space-x-2">{["#d8f16a", "#ffc6b5", "#cfc2ff"].map((color, i) => <span key={i} className="h-8 w-8 rounded-full border-[3px] border-[#fff4dd]" style={{ background: color }}/>)}</div><span>Impressos sob demanda, com carinho.</span></div>
      </div>

      <div key={`art-${active}`} className="banner-fade-in relative mx-auto flex aspect-[1.12] w-full max-w-[620px] items-center justify-center lg:aspect-square">
        <div className="absolute inset-[8%] rotate-[-7deg] rounded-[34%] transition-colors duration-700" style={{ background: banner.accent }}/>
        <div className="absolute left-[10%] top-[15%] h-3 w-3 rounded-full bg-[#5b3cc4]"/><div className="absolute right-[8%] top-[35%] h-3 w-3 rounded-full bg-[#ff7867]"/><div className="absolute bottom-[14%] left-[23%] h-2 w-2 rounded-full bg-[#ffbf3f]"/>
        <div className="relative z-10 w-[64%] rotate-[-8deg] transition-transform duration-700 hover:rotate-0"><ProductArt art={banner.art} color={banner.color} className="aspect-square rounded-[30%] soft-shadow"/></div>
        <div className="absolute bottom-[13%] right-[3%] rotate-[7deg] rounded-full border-2 border-[#29233e] bg-[#ddf46a] px-4 py-3 text-center shadow-lg sm:px-5"><span className="display text-xs font-bold sm:text-sm">{banner.badge}</span></div>
        <div className="absolute left-[8%] top-[13%] rotate-[-12deg] rounded-2xl bg-[#fff9ed] px-3 py-2 text-[10px] font-bold uppercase tracking-[.12em] text-[#5b3cc4] shadow-md">feito à mão, em 3D</div>
      </div>
    </div>

    <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/70 bg-white/70 px-3 py-2 backdrop-blur sm:bottom-7">
      <button aria-label="Banner anterior" onClick={() => move(-1)} className="grid h-8 w-8 place-items-center rounded-full text-[#5b3cc4] transition hover:bg-[#eae3ff]"><ArrowLeft size={16}/></button>
      <div className="flex items-center gap-2">{banners.map((item, index) => <button key={item.eyebrow} aria-label={`Ir para banner ${index + 1}`} aria-current={active === index} onClick={() => setActive(index)} className={`h-2 rounded-full transition-all ${active === index ? "w-7 bg-[#5b3cc4]" : "w-2 bg-[#c9bfdc] hover:bg-[#9b8bc1]"}`}/>)}</div>
      <span className="px-1 text-[10px] font-bold tabular-nums text-[#817a8d]">0{active + 1} / 0{banners.length}</span>
      <button aria-label="Próximo banner" onClick={() => move(1)} className="grid h-8 w-8 place-items-center rounded-full text-[#5b3cc4] transition hover:bg-[#eae3ff]"><ArrowRight size={16}/></button>
    </div>
    <div className="absolute bottom-8 right-9 hidden items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#918c9b] xl:flex">deslize para descobrir <ArrowDown size={12}/></div>
  </section>;
}
