import { StorefrontHeader } from "@/components/storefront-header";
import { CheckoutFlow } from "@/components/checkout-flow";

export default function CheckoutPage() {
  return <main className="min-h-screen bg-[#fff9ed]"><div className="bg-[#ddf46a] px-4 py-2 text-center text-xs font-semibold tracking-[.12em] text-[#29233e]">PAGAMENTO SEGURO · CHECKOUT TRANSPARENTE</div><StorefrontHeader/><div className="mx-auto max-w-[1320px] px-5 py-8 sm:px-9 sm:py-12"><header className="mb-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Quase lá</p><h1 className="display mt-2 text-4xl font-bold sm:text-5xl">Finalizar pedido<span className="text-[#ff7867]">.</span></h1><p className="mt-2 text-sm text-[#817a8d]">O total final aparece antes de você pagar.</p></header><CheckoutFlow/></div></main>;
}
