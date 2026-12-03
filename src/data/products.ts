export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  color: string;
  art: "orb" | "flower" | "cube" | "wave" | "shell" | "loop";
  label?: string;
};

export function formatPrice(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
