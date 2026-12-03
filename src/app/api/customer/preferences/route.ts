import { NextResponse } from "next/server";
import { z } from "zod";
import { getStorefrontProducts } from "@/lib/storefront/catalog";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";

const cartItem = z.object({ slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), quantity: z.number().int().min(1).max(99), color: z.string().trim().min(1).max(80) });
const schema = z.object({ favorite_slugs: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).max(500).optional(), cart_items: z.array(cartItem).max(50).optional() }).refine(value => value.favorite_slugs !== undefined || value.cart_items !== undefined);

export async function GET() {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  const service = createServiceClient();
  const { data, error } = await service.from("customer_preferences").select("favorite_slugs,cart_items").eq("user_id", customer.user.id).maybeSingle();
  if (error) return NextResponse.json({ error: "Aplique a migration de preferências de clientes no Supabase." }, { status: 503 });
  const products = await getStorefrontProducts();
  const bySlug = new Map(products.map(product => [product.id, product]));
  const cart = Array.isArray(data?.cart_items) ? data.cart_items.flatMap((raw: unknown) => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as { slug?: unknown; quantity?: unknown; color?: unknown };
    const product = typeof item.slug === "string" ? bySlug.get(item.slug) : null;
    if (!product || typeof item.quantity !== "number" || typeof item.color !== "string") return [];
    return [{ product, quantity: Math.max(1, Math.min(99, Math.floor(item.quantity))), color: item.color.slice(0, 80) }];
  }) : [];
  const favoriteSlugs = data?.favorite_slugs ?? [];
  const favorites = products.filter(product => favoriteSlugs.includes(product.id));
  return NextResponse.json({ favorite_slugs: favoriteSlugs, favorites, cart_items: cart });
}

export async function PUT(request: Request) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Preferências inválidas." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira os favoritos e itens da sacola." }, { status: 400 });
  const service = createServiceClient();
  const { data: existing, error: readError } = await service.from("customer_preferences").select("favorite_slugs,cart_items").eq("user_id", customer.user.id).maybeSingle();
  if (readError) return NextResponse.json({ error: "Não foi possível ler suas preferências salvas." }, { status: 503 });
  const favorites = parsed.data.favorite_slugs ?? existing?.favorite_slugs ?? [];
  const cart = parsed.data.cart_items ?? existing?.cart_items ?? [];
  const payload = {
    user_id: customer.user.id,
    favorite_slugs: [...new Set(favorites)],
    cart_items: cart,
    updated_at: new Date().toISOString(),
  };
  const { error } = await service.from("customer_preferences").upsert(payload);
  if (error) return NextResponse.json({ error: "Não foi possível guardar as preferências." }, { status: 503 });
  return NextResponse.json({ ok: true });
}
