import "server-only";
import { unstable_cache } from "next/cache";
import { products as demoProducts, type Product } from "@/data/products";
import { createServiceClient } from "@/lib/supabase/service";

const getCachedProducts = unstable_cache(async (): Promise<Product[]> => {
  const supabase = createServiceClient();
  const { data, error } = await supabase.from("products").select("id,slug,name,description,price_cents,featured,display_color,display_art,categories(name)").eq("status", "active").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(raw => {
    const row = raw as unknown as { id: string; slug: string; name: string; description: string; price_cents: number; featured: boolean; display_color: string; display_art: Product["art"]; categories: { name: string } | { name: string }[] | null };
    const category = Array.isArray(row.categories) ? row.categories[0]?.name : row.categories?.name;
    return { id: row.slug, name: row.name, category: category ?? "Sensorial", price: row.price_cents / 100, description: row.description, color: row.display_color, art: row.display_art, ...(row.featured ? { label: "Destaque" } : {}) };
  });
}, ["sensorial-storefront-products-v1"], { revalidate: 300, tags: ["storefront-products"] });

export async function getStorefrontProducts() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return demoProducts;
  try { return await getCachedProducts(); } catch { return demoProducts; }
}
