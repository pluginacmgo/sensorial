import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminContext } from "@/lib/supabase/admin";

const updateInput = z.object({
  status: z.enum(["queued", "printing", "quality_check", "packing", "completed", "cancelled"]),
  progress: z.number().int().min(0).max(100),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await getAdminContext();
  if (!context) return NextResponse.json({ error: "Acesso administrativo necessário." }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: "Identificador de ordem inválido." }, { status: 400 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "O corpo da solicitação não é JSON válido." }, { status: 400 }); }
  const parsed = updateInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Confira o status e o progresso." }, { status: 400 });
  const { error } = await context.supabase.from("production_jobs").update(parsed.data).eq("id", id);
  if (error) return NextResponse.json({ error: "Não foi possível atualizar a ordem." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
