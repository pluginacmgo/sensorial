import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin";

const schema = z.object({ name: z.string().trim().min(2).max(60), slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) });

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados da categoria inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Informe nome e endereço válidos para a categoria." }, { status: 400 });
  const { data, error } = await context.supabase.from("categories").insert(parsed.data).select("id,name,slug,is_active").single();
  if (error) return NextResponse.json({ error: error.code === "23505" ? "Já existe uma categoria com este nome ou endereço." : "Não foi possível criar a categoria." }, { status: error.code === "23505" ? 409 : 500 });
  return NextResponse.json({ category: data }, { status: 201 });
}
