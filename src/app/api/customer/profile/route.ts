import { NextResponse } from "next/server";
import { z } from "zod";
import { decryptSettings, encryptSettings } from "@/lib/integrations/encryption";
import { getVerifiedCustomer } from "@/lib/supabase/customer";
import { createServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  name: z.string().max(120), cpf: z.string().max(18), phone: z.string().max(30), cep: z.string().max(9),
  street: z.string().max(160), number: z.string().max(30), complement: z.string().max(100), neighborhood: z.string().max(100), city: z.string().max(100), state: z.string().max(2),
});
type CustomerProfile = z.infer<typeof schema>;

export async function GET() {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Confirme o e-mail da conta para recuperar seus dados." }, { status: 401 });
  try {
    const service = createServiceClient();
    const { data, error } = await service.from("customer_checkout_profiles").select("encrypted_profile").eq("user_id", customer.user.id).maybeSingle();
    if (error) throw new Error("Aplique a migration de perfis de checkout no Supabase.");
    const profile = data ? decryptSettings<CustomerProfile>(data.encrypted_profile) : null;
    return NextResponse.json({ profile });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível recuperar os dados da conta." }, { status: 503 }); }
}

export async function PUT(request: Request) {
  const customer = await getVerifiedCustomer();
  if (!customer) return NextResponse.json({ error: "Confirme o e-mail da conta antes de salvar dados do checkout." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Dados inválidos." }, { status: 400 }); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Confira os dados do checkout." }, { status: 400 });
  try {
    const service = createServiceClient();
    const { error } = await service.from("customer_checkout_profiles").upsert({ user_id: customer.user.id, encrypted_profile: encryptSettings(parsed.data), updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar os dados da conta.");
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar os dados da conta." }, { status: 503 }); }
}
