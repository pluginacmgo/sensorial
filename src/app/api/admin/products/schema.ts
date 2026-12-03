import { z } from "zod";

export const productInput = z.object({
  sku: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(3000).default(""),
  category_id: z.string().uuid().nullable().default(null),
  price_cents: z.number().int().positive().max(100_000_000),
  status: z.enum(["draft", "active", "archived"]),
  featured: z.boolean().default(false),
  display_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  display_art: z.enum(["orb", "flower", "cube", "wave", "shell", "loop"]),
  stock_quantity: z.number().int().min(0).max(1_000_000),
  material_name: z.string().trim().max(80).nullable().default(null),
  filament_grams: z.number().int().min(0).nullable().default(null),
  print_minutes: z.number().int().min(0).nullable().default(null),
  weight_grams: z.number().int().positive().max(100000).nullable().default(null),
  package_height_cm: z.number().positive().max(500).nullable().default(null),
  package_width_cm: z.number().positive().max(500).nullable().default(null),
  package_length_cm: z.number().positive().max(500).nullable().default(null),
}).superRefine((product, context) => {
  if (product.status !== "active") return;
  if (product.stock_quantity < 1) context.addIssue({ code: "custom", path: ["stock_quantity"], message: "Informe ao menos uma unidade em estoque para publicar." });
  if (!product.weight_grams || !product.package_height_cm || !product.package_width_cm || !product.package_length_cm) {
    context.addIssue({ code: "custom", path: ["weight_grams"], message: "Preencha peso e dimensões da embalagem para publicar e calcular o frete." });
  }
});
