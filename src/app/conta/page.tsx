import { CustomerAccount } from "@/components/customer-account";

type AccountPageProps = { searchParams: Promise<{ next?: string }> };

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const params = await searchParams;
  const nextPath = params.next?.startsWith("/") && !params.next.startsWith("//") ? params.next : "/conta";
  return <CustomerAccount nextPath={nextPath} section="overview"/>;
}
