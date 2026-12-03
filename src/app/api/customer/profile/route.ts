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
    const [{ data, error }, { data: identity }] = await Promise.all([
      service.from("customer_checkout_profiles").select("encrypted_profile").eq("user_id", customer.user.id).maybeSingle(),
      service.from("profiles").select("full_name").eq("id", customer.user.id).maybeSingle(),
    ]);
    if (error) throw new Error("Aplique a migration de perfis de checkout no Supabase.");
    const profile = data ? decryptSettings<CustomerProfile>(data.encrypted_profile) : null;
    return NextResponse.json({ profile: profile ? { ...profile, full_name: identity?.full_name ?? profile.name } : { full_name: identity?.full_name ?? "" } });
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
    const { error: identityError } = await service.from("profiles").update({ full_name: parsed.data.name, updated_at: new Date().toISOString() }).eq("id", customer.user.id);
    if (identityError) throw new Error("Não foi possível atualizar o nome do perfil.");
    const { error } = await service.from("customer_checkout_profiles").upsert({ user_id: customer.user.id, encrypted_profile: encryptSettings(parsed.data), updated_at: new Date().toISOString() });
    if (error) throw new Error("Não foi possível salvar os dados da conta.");
    const address = { label: "Endereço principal", name: parsed.data.name, phone: parsed.data.phone, cep: parsed.data.cep, street: parsed.data.street, number: parsed.data.number, complement: parsed.data.complement, neighborhood: parsed.data.neighborhood, city: parsed.data.city, state: parsed.data.state };
    if (address.cep && address.street && address.number && address.neighborhood && address.city && address.state) {
      const { data: currentAddress, error: addressReadError } = await service.from("customer_addresses").select("id,label").eq("user_id", customer.user.id).eq("is_default", true).maybeSingle();
      if (addressReadError) throw new Error("Aplique a migration de endereços salvos no Supabase.");
      if (currentAddress) {
        const { error: addressError } = await service.from("customer_addresses").update({ encrypted_address: encryptSettings({ ...address, label: currentAddress.label }), updated_at: new Date().toISOString() }).eq("id", currentAddress.id).eq("user_id", customer.user.id);
        if (addressError) throw new Error("Não foi possível atualizar o endereço principal.");
      } else {
        const { error: addressError } = await service.from("customer_addresses").insert({ user_id: customer.user.id, label: address.label, encrypted_address: encryptSettings(address), is_default: true });
        if (addressError) throw new Error("Não foi possível salvar o endereço principal.");
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Não foi possível salvar os dados da conta." }, { status: 503 }); }
}
