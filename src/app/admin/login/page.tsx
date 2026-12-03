import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminContext } from "@/lib/supabase/admin";
import { LoginForm } from "@/app/admin/login/login-form";

type LoginPageProps = { searchParams: Promise<{ denied?: string }> };

export default async function AdminLoginPage({ searchParams }: LoginPageProps) {
  const context = await getAdminContext();
  if (context) redirect("/admin");
  const params = await searchParams;

  return <main className="grid min-h-screen bg-[#fff4dd] px-5 py-10 lg:grid-cols-2 lg:px-0 lg:py-0">
    <section className="relative hidden overflow-hidden bg-[#5b3cc4] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-20">
      <div className="absolute -right-20 top-24 h-96 w-96 rounded-full bg-[#ddf46a] opacity-90"/><div className="absolute bottom-[-160px] left-[-70px] h-[420px] w-[420px] rounded-full bg-[#ff7867]"/>
      <Link href="/" className="display relative z-10 text-3xl font-extrabold tracking-[-.075em]">sensorial<span className="text-[#ddf46a]">.</span></Link>
      <div className="relative z-10 max-w-[510px]"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#ddf46a]">Bastidores da Sensorial</p><h1 className="display mt-5 text-6xl font-bold leading-[1.02]">Sua operação, no ritmo certo.</h1><p className="mt-5 max-w-[380px] text-base leading-7 text-white/75">Acompanhe produtos, pedidos e produção em um só lugar.</p></div>
      <p className="relative z-10 text-xs text-white/70">Painel administrativo · Sensorial Studio</p>
    </section>
    <section className="flex items-center justify-center lg:px-12">
      <div className="w-full max-w-[420px] rounded-[28px] bg-[#fffdf8] p-7 shadow-[0_20px_65px_rgba(48,35,82,.12)] sm:p-10">
        <Link href="/" className="display text-2xl font-extrabold tracking-[-.075em] lg:hidden">sensorial<span className="text-[#ff7867]">.</span></Link>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.18em] text-[#ff7867]">Área administrativa</p>
        <h2 className="display mt-2 text-3xl font-bold text-[#29233e] sm:text-4xl">Boas-vindas de volta.</h2>
        <p className="mt-3 text-sm leading-6 text-[#817a8d]">Entre com a conta de administradora da loja.</p>
        {params.denied && <p className="mt-4 rounded-xl bg-[#fff0ed] px-4 py-3 text-sm text-[#a74438]">Esta conta não tem permissão para acessar o painel.</p>}
        <LoginForm />
      </div>
    </section>
  </main>;
}
