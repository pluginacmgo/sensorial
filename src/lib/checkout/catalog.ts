import "server-only";
import { createHash } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";

export type RequestedItem = { slug: string; quantity: number; color?: string };
export type TrustedItem = { id: string; slug: string; sku: string; name: string; price_cents: number; quantity: number; color_name: string; weight_grams: number; package_height_cm: number; package_width_cm: number; package_length_cm: number };

export async function getTrustedItems(items: RequestedItem[]) {
  if (!items.length || items.length > 50) throw new Error("A sacola está vazia ou tem itens demais.");
  const merged = new Map<string, { slug: string; color: string; quantity: number }>();
  for (const item of items) {
    const color = item.color?.trim().slice(0, 80) ?? "Padrão";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99 || !color) throw new Error("Confira os produtos e quantidades da sacola.");
    const key = `${item.slug}\u0000${color}`; const previous = merged.get(key);
    merged.set(key, { slug: item.slug, color, quantity: (previous?.quantity ?? 0) + item.quantity });
  }
  const supabase = createServiceClient();
  const slugs = [...new Set([...merged.values()].map(item => item.slug))];
  const { data: products, error } = await supabase.from("products").select("id,slug,sku,name,price_cents,status").in("slug", slugs);
  if (error || !products || products.length !== slugs.length || products.some(product => product.status !== "active")) throw new Error("Um ou mais produtos não estão disponíveis no catálogo da loja.");
  const ids = products.map(product => product.id);
  const { data: specs, error: specsError } = await supabase.from("product_specs").select("product_id,stock_quantity,weight_grams,package_height_cm,package_width_cm,package_length_cm").in("product_id", ids);
  if (specsError || !specs) throw new Error("Não foi possível conferir estoque e dados de envio.");
  const rows: TrustedItem[] = [...merged.values()].map(requested => {
    const product = products.find(row => row.slug === requested.slug)!;
    const spec = specs.find(row => row.product_id === product.id);
    const totalRequested = [...merged.values()].filter(item => item.slug === product.slug).reduce((sum, item) => sum + item.quantity, 0);
    const quantity = requested.quantity;
    if (!spec || spec.stock_quantity < totalRequested) throw new Error(`Estoque insuficiente para ${product.name}.`);
    if (!spec.weight_grams || !spec.package_height_cm || !spec.package_width_cm || !spec.package_length_cm) throw new Error(`Complete peso e dimensões da embalagem de ${product.name} no admin antes de vender.`);
    return { id: product.id, slug: product.slug, sku: product.sku, name: product.name, price_cents: product.price_cents, quantity, color_name: requested.color, weight_grams: spec.weight_grams, package_height_cm: Number(spec.package_height_cm), package_width_cm: Number(spec.package_width_cm), package_length_cm: Number(spec.package_length_cm) };
  });
  return rows.sort((a, b) => a.slug.localeCompare(b.slug));
}

export function itemFingerprint(items: TrustedItem[], cep: string) {
  const summary = items.map(({ id, quantity, price_cents, color_name }) => ({ id, quantity, price_cents, color_name }));
  return createHash("sha256").update(JSON.stringify({ items: summary, cep: cep.replace(/\D/g, "") })).digest("hex");
}

export function subtotalCents(items: TrustedItem[]) { return items.reduce((sum, item) => sum + item.price_cents * item.quantity, 0); }
