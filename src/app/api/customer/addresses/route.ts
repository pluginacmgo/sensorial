import { NextResponse } from "next/server";
import { z } from "zod";
import { encryptSettings, decryptSettings } from "@/lib/integrations/encryption";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";

const addressSchema = z.object({ label: z.string().trim().min(1).max(40), name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30), cep: z.string().trim().max(9), street: z.string().trim().min(2).max(160), number: z.string().trim().min(1).max(30), complement: z.string().trim().max(100), neighborhood: z.string().trim().min(2).max(100), city: z.string().trim().min(2).max(100), state: z.string().trim().length(2) });
type Address = z.infer<typeof addressSchema>;

export async function GET() {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  const service = createServiceClient();
  const { data, error } = await service.from("customer_addresses").select("id,label,encrypted_address,is_default,created_at,updated_at").eq("user_id", customer.user.id).order("is_default", { ascending: false }).order("updated_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Aplique a migration de endereços no Supabase." }, { status: 503 });
  try { return NextResponse.json({ addresses: (data ?? []).map(row => { const address = decryptSettings<Address>(row.encrypted_address); return { id: row.id, ...address, label: row.label, is_default: row.is_default }; }) }); }
  catch { return NextResponse.json({ error: "Não foi possível descriptografar os endereços salvos." }, { status: 503 }); }
}

export async function POST(request: Request) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Endereço inválido." }, { status: 400 }); }
  const parsed = z.object({ address: addressSchema, is_default: z.boolean().default(false) }).safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira os dados do endereço." }, { status: 400 });
  const service = createServiceClient();
  const { count, error: countError } = await service.from("customer_addresses").select("id", { count: "exact", head: true }).eq("user_id", customer.user.id);
  if (countError) return NextResponse.json({ error: "Não foi possível validar a quantidade de endereços." }, { status: 503 });
  if ((count ?? 0) >= 20) return NextResponse.json({ error: "Você pode salvar até 20 endereços." }, { status: 400 });
  const makeDefault = parsed.data.is_default || (count ?? 0) === 0;
  if (makeDefault) {
    const { error: clearError } = await service.from("customer_addresses").update({ is_default: false }).eq("user_id", customer.user.id);
    if (clearError) return NextResponse.json({ error: "Não foi possível atualizar o endereço principal." }, { status: 503 });
  }
  const { data, error } = await service.from("customer_addresses").insert({ user_id: customer.user.id, label: parsed.data.address.label, encrypted_address: encryptSettings(parsed.data.address), is_default: makeDefault }).select("id,label,is_default").single();
  if (error || !data) return NextResponse.json({ error: "Não foi possível salvar o endereço." }, { status: 503 });
  return NextResponse.json({ address: { ...data, ...parsed.data.address } }, { status: 201 });
}
