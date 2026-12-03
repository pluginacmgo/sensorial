"use client";

import { useActionState } from "react";
import { LockKeyhole, LogIn } from "lucide-react";
import { adminLogin, type LoginState } from "@/app/admin/actions";

const initialState: LoginState = { error: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(adminLogin, initialState);

  return <form action={action} className="mt-7 space-y-4">
    <label className="block text-sm font-semibold text-[#29233e]">E-mail
      <input name="email" type="email" autoComplete="username" required className="mt-2 h-12 w-full rounded-xl border border-[#e5d9c9] bg-white px-4 text-sm outline-none transition focus:border-[#5b3cc4] focus:ring-2 focus:ring-[#5b3cc4]/10" placeholder="voce@exemplo.com" />
    </label>
    <label className="block text-sm font-semibold text-[#29233e]">Senha
      <input name="password" type="password" autoComplete="current-password" minLength={8} required className="mt-2 h-12 w-full rounded-xl border border-[#e5d9c9] bg-white px-4 text-sm outline-none transition focus:border-[#5b3cc4] focus:ring-2 focus:ring-[#5b3cc4]/10" placeholder="Sua senha" />
    </label>
    {state.error && <p role="alert" className="rounded-xl bg-[#fff0ed] px-4 py-3 text-sm text-[#a74438]">{state.error}</p>}
    <button disabled={pending} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#5b3cc4] text-sm font-bold text-white transition hover:bg-[#462b9f] disabled:cursor-wait disabled:opacity-60"><LogIn size={17}/>{pending ? "Entrando..." : "Entrar no painel"}</button>
    <p className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-[#817a8d]"><LockKeyhole size={12}/> Acesso restrito à equipe administradora.</p>
  </form>;
}
