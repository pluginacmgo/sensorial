import { NextResponse } from "next/server";
import { getStorefrontProducts } from "@/lib/storefront/catalog";

function normalize(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }

export async function GET(request: Request) {
  const term = normalize(new URL(request.url).searchParams.get("q") ?? "");
  if (!term || term.length > 100) return NextResponse.json({ products: [] });
  const products = await getStorefrontProducts();
  return NextResponse.json({ products: products.filter(product => normalize(`${product.name} ${product.description} ${product.category}`).includes(term)).slice(0, 4) });
}
