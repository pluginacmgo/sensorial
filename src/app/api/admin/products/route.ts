import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/supabase/admin";
import { productInput } from "@/app/api/admin/products/schema";
import { revalidateTag } from "next/cache";

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "O corpo da solicitação não é JSON válido." }, { status: 400 }); }
  const parsed = productInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Confira os campos do produto.", details: parsed.error.flatten().fieldErrors }, { status: 400 });

  const { stock_quantity, material_name, filament_grams, print_minutes, weight_grams, package_height_cm, package_width_cm, package_length_cm, ...product } = parsed.data;
  const { data, error } = await context.supabase.from("products").insert(product).select("id").single();
  if (error) {
    if (error.code === "42703" || error.code === "PGRST204" || error.code === "42P01") {
      return NextResponse.json({ error: "O catálogo do Supabase está desatualizado. Aplique as migrations 001, 002 e 202612020003_checkout_integrations.sql no SQL Editor e tente novamente." }, { status: 503 });
    }
    const status = error.code === "23505" ? 409 : error.code === "23503" ? 400 : 500;
    return NextResponse.json({ error: status === 409 ? "SKU ou slug já cadastrado." : status === 400 ? "A categoria selecionada não existe." : "Não foi possível salvar o produto." }, { status });
  }
  const { error: specsError } = await context.supabase.from("product_specs").insert({ product_id: data.id, stock_quantity, material_name, filament_grams, print_minutes, weight_grams, package_height_cm, package_width_cm, package_length_cm });
  if (specsError) {
    await context.supabase.from("products").delete().eq("id", data.id);
    if (specsError.code === "42703" || specsError.code === "PGRST204" || specsError.code === "42P01") {
      return NextResponse.json({ error: "A ficha técnica do catálogo não foi criada no Supabase. Aplique as migrations 001, 002 e 202612020003_checkout_integrations.sql no SQL Editor." }, { status: 503 });
    }
    return NextResponse.json({ error: "O produto foi validado, mas não foi possível salvar estoque e ficha técnica." }, { status: 500 });
  }
  revalidateTag("storefront-products", "max");
  return NextResponse.json({ id: data.id }, { status: 201 });
}
