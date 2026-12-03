import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidateTag } from "next/cache";
import { getAdminContext } from "@/lib/supabase/admin";

const schema = z.object({ name: z.string().trim().min(2).max(60), slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), is_active: z.boolean() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Identificador de categoria inválido." }, { status: 400 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados da categoria inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira o nome, endereço e status da categoria." }, { status: 400 });
  const { data, error } = await context.supabase.from("categories").update(parsed.data).eq("id", id).select("id,name,slug,is_active").maybeSingle();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "Já existe uma categoria com este nome ou endereço." : "Não foi possível atualizar a categoria." }, { status: error.code === "23505" ? 409 : 500 });
  if (!data) return NextResponse.json({ error: "Categoria não encontrada." }, { status: 404 });
  revalidateTag("storefront-products", "max");
  return NextResponse.json({ category: data });
}
