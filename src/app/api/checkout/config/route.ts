import { NextResponse } from "next/server";
import { loadIntegrationSettings } from "@/lib/integrations/settings";

export const revalidate = 60;

export async function GET() {
  try {
    const { settings } = await loadIntegrationSettings();
    if (!settings.enabled || !settings.mp_public_key) return NextResponse.json({ enabled: false, error: "O checkout está temporariamente indisponível." }, { status: 503 });
    return NextResponse.json({ enabled: true, publicKey: settings.mp_public_key, environment: settings.environment, cardEnabled: settings.card_enabled, pixEnabled: settings.pix_enabled, threeDsEnabled: settings.three_ds_enabled, maxInstallments: settings.max_installments, pixDiscountEnabled: settings.pix_discount_enabled, pixDiscountPercent: settings.pix_discount_percent });
  } catch {
    return NextResponse.json({ enabled: false, error: "As configurações de pagamento ainda não estão prontas." }, { status: 503 });
  }
}
