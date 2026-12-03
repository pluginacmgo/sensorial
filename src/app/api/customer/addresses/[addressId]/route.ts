import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { encryptSettings } from "@/lib/integrations/encryption";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";

const addressSchema = z.object({ label: z.string().trim().min(1).max(40), name: z.string().trim().min(2).max(120), phone: z.string().trim().max(30), cep: z.string().trim().max(9), street: z.string().trim().min(2).max(160), number: z.string().trim().min(1).max(30), complement: z.string().trim().max(100), neighborhood: z.string().trim().min(2).max(100), city: z.string().trim().min(2).max(100), state: z.string().trim().length(2) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ addressId: string }> }) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  const { addressId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(addressId)) return NextResponse.json({ error: "Endereço inválido." }, { status: 400 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Endereço inválido." }, { status: 400 }); }
  const parsed = z.object({ address: addressSchema, is_default: z.boolean() }).safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira os dados do endereço." }, { status: 400 });
  const service = createServiceClient();
  const { data: current } = await service.from("customer_addresses").select("id,is_default").eq("id", addressId).eq("user_id", customer.user.id).maybeSingle();
  if (!current) return NextResponse.json({ error: "Endereço não encontrado." }, { status: 404 });
  if (parsed.data.is_default) {
    const { error: clearError } = await service.from("customer_addresses").update({ is_default: false }).eq("user_id", customer.user.id).neq("id", addressId);
    if (clearError) return NextResponse.json({ error: "Não foi possível atualizar o endereço principal." }, { status: 503 });
  }
  const { data, error } = await service.from("customer_addresses").update({ label: parsed.data.address.label, encrypted_address: encryptSettings(parsed.data.address), is_default: parsed.data.is_default }).eq("id", addressId).eq("user_id", customer.user.id).select("id,label,is_default").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Não foi possível atualizar o endereço." }, { status: 404 });
  if (current.is_default && !parsed.data.is_default) {
    const { data: next } = await service.from("customer_addresses").select("id").eq("user_id", customer.user.id).neq("id", addressId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (next) await service.from("customer_addresses").update({ is_default: true }).eq("id", next.id).eq("user_id", customer.user.id);
  }
  return NextResponse.json({ address: { ...data, ...parsed.data.address } });
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ addressId: string }> }) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Entre na sua conta verificada." }, { status: 401 });
  const { addressId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(addressId)) return NextResponse.json({ error: "Endereço inválido." }, { status: 400 });
  const service = createServiceClient();
  const { data, error } = await service.from("customer_addresses").delete().eq("id", addressId).eq("user_id", customer.user.id).select("id,is_default").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Endereço não encontrado." }, { status: 404 });
  if (data.is_default) {
    const { data: next } = await service.from("customer_addresses").select("id").eq("user_id", customer.user.id).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (next) await service.from("customer_addresses").update({ is_default: true }).eq("id", next.id).eq("user_id", customer.user.id);
  }
  return NextResponse.json({ ok: true });
}
