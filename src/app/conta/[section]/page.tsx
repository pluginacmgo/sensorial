import { notFound } from "next/navigation";
import { CustomerAccount, type AccountSection } from "@/components/customer-account";

const sections: Record<string, AccountSection> = {
  perfil: "profile",
  enderecos: "addresses",
  pedidos: "orders",
  favoritos: "favorites",
  pagamentos: "payments",
};

export default async function AccountSectionPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  const accountSection = sections[section];
  if (!accountSection) notFound();
  const nextPath = query.next?.startsWith("/") && !query.next.startsWith("//") ? query.next : `/conta/${section}`;
  return <CustomerAccount section={accountSection} nextPath={nextPath}/>;
}
