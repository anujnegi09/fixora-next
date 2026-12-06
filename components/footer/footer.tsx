import Link from "next/link";

import { AuthTrigger } from "@/components/auth/auth-trigger";

export function Footer() {
  return <footer className="border-t border-slate-200 bg-white text-slate-600"><div className="mx-auto grid max-w-7xl gap-8 px-6 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-10"><div><Link href="/" className="text-2xl font-black tracking-[-0.04em] text-slate-950">Fixora</Link><p className="mt-3 max-w-sm text-sm leading-6">Trusted local help for homes, routines, and everyday needs in Dehradun.</p></div><div><h2 className="text-sm font-black uppercase tracking-[0.16em] text-[#0f766e]">Explore</h2><div className="mt-4 flex flex-col gap-3 text-sm"><Link href="/services" className="transition hover:text-[#0f766e]">Find services</Link><Link href="/onboarding" className="transition hover:text-[#0f766e]">Become a provider</Link></div></div><div><h2 className="text-sm font-black uppercase tracking-[0.16em] text-[#0f766e]">Account</h2><div className="mt-4 flex flex-col items-start gap-3 text-sm"><AuthTrigger className="transition hover:text-[#0f766e]">Sign in</AuthTrigger><Link href="/dashboard" className="transition hover:text-[#0f766e]">Customer dashboard</Link></div></div></div><div className="border-t border-slate-100 px-6 py-5 text-center text-xs text-slate-400">© Fixora. Local help, made easy.</div></footer>;
}
