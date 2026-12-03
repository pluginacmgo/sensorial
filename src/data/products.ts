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

export const products: Product[] = [
  { id: "orbital", name: "Orbital", category: "Movimento", price: 39.9, description: "Um giro suave para mãos inquietas.", color: "#d8f16a", art: "orb", label: "Mais querido" },
  { id: "jardim", name: "Jardim de bolso", category: "Texturas", price: 34.9, description: "Pequenas formas, muitas sensações.", color: "#ffc6b5", art: "flower", label: "Novo" },
  { id: "geodo", name: "Geodo", category: "Texturas", price: 29.9, description: "Facetas para explorar com a ponta dos dedos.", color: "#cfc2ff", art: "cube" },
  { id: "marola", name: "Marola", category: "Movimento", price: 42.9, description: "Ondas contínuas que acalmam o ritmo.", color: "#aee8f0", art: "wave" },
  { id: "concha", name: "Concha", category: "Texturas", price: 36.9, description: "Curvas orgânicas inspiradas pelo mar.", color: "#ffc6dc", art: "shell" },
  { id: "elo", name: "Elo", category: "Movimento", price: 32.9, description: "Um ciclo tátil para levar com você.", color: "#ffd888", art: "loop" },
];

export function formatPrice(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
