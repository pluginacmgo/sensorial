import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin";

const createJobInput = z.object({
  product_id: z.string().uuid().nullable(),
  printer_id: z.string().uuid().nullable().default(null),
  quantity: z.number().int().positive().max(10000),
  notes: z.string().trim().max(1000).nullable().default(null),
});

export async function POST(request: Request) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "O corpo da solicitação não é JSON válido." }, { status: 400 }); }
  const parsed = createJobInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Confira produto e quantidade." }, { status: 400 });

  const { data, error } = await context.supabase.from("production_jobs").insert(parsed.data).select("id").single();
  if (error) return NextResponse.json({ error: "Não foi possível criar a ordem de produção." }, { status: error.code === "23503" ? 400 : 500 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}
