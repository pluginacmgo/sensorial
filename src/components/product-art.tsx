import type { Product } from "@/data/products";

export function ProductArt({ art, color, className = "" }: { art: Product["art"]; color: string; className?: string }) {
  const common = { fill: "none", stroke: "#54705a", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return <div className={`product-art flex items-center justify-center ${className}`} style={{ background: color }}>
    <svg viewBox="0 0 180 180" className="h-[72%] w-[72%] drop-shadow-[0_15px_12px_rgba(52,64,46,.18)]" aria-hidden="true">
      {art === "orb" && <g {...common}><circle cx="90" cy="90" r="38" fill="#f9f8f1"/><ellipse cx="90" cy="90" rx="67" ry="24" transform="rotate(-33 90 90)"/><ellipse cx="90" cy="90" rx="67" ry="24" transform="rotate(33 90 90)"/><circle cx="90" cy="90" r="9" fill="#95ab84"/></g>}
      {art === "flower" && <g {...common} fill="#f9f8f1">{Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx="90" cy="59" rx="14" ry="29" transform={`rotate(${i * 45} 90 90)`}/>)}<circle cx="90" cy="90" r="16" fill="#d2a770"/></g>}
      {art === "cube" && <g {...common} fill="#f9f8f1"><path d="m90 25 56 32v66l-56 32-56-32V57z"/><path d="m34 57 56 33 56-33M90 90v65M62 41l56 33v33l-28 16-28-16V74z"/></g>}
      {art === "wave" && <g {...common}><path d="M28 92c20-54 38-54 58 0s38 54 66 0" strokeWidth="16"/><path d="M32 118c19-38 36-38 54 0s35 38 62 0" strokeWidth="9" opacity=".55"/></g>}
      {art === "shell" && <g {...common}><path d="M90 150c-40 0-66-27-58-60 6-28 35-49 58-60 23 11 52 32 58 60 8 33-18 60-58 60z" fill="#f9f8f1"/><path d="M90 30v119M90 33 62 144M90 33l28 111M90 33 43 119M90 33l47 86"/></g>}
      {art === "loop" && <g {...common}><path d="M111 37c-28-13-66 0-75 31-11 37 23 71 53 70 22-1 37-21 55-50 15-25 11-47-8-52-21-6-33 24-49 51-14 24-31 40-47 29-13-9-13-33 1-48 13-14 31-14 46-6" strokeWidth="13"/></g>}
    </svg>
  </div>;
}
