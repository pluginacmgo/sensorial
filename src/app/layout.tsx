import type { Metadata } from "next";
import "@fontsource-variable/rubik";
import "./globals.css";
import { CustomerSync } from "@/components/customer-sync";

export const metadata: Metadata = {
  title: "Sensorial — objetos para sentir",
  description: "Objetos sensoriais feitos em impressão 3D, pensados para acompanhar suas pausas e descobertas.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body suppressHydrationWarning><CustomerSync/>{children}</body></html>;
}
