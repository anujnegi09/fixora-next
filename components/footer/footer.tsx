import Link from "next/link";

import { AuthTrigger } from "@/components/auth/auth-trigger";

export function Footer() {
  return (
    <footer className="border-t border-[#dce4da] bg-[#173f34] text-[#f8f6f0]">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-10">
        <div><Link href="/" className="text-2xl font-black tracking-[-0.04em]">Fixora</Link><p className="mt-3 max-w-sm text-sm leading-6 text-[#c5d5ca]">Trusted local help for homes, routines, and everyday needs in Dehradun.</p></div>
        <div><h2 className="text-sm font-black uppercase tracking-[0.16em] text-[#f6c66f]">Explore</h2><div className="mt-4 flex flex-col gap-3 text-sm text-[#c5d5ca]"><Link href="/services" className="transition hover:text-white">Find services</Link><Link href="/onboarding" className="transition hover:text-white">Become a provider</Link></div></div>
        <div><h2 className="text-sm font-black uppercase tracking-[0.16em] text-[#f6c66f]">Account</h2><div className="mt-4 flex flex-col items-start gap-3 text-sm text-[#c5d5ca]"><AuthTrigger className="transition hover:text-white">Sign in</AuthTrigger><Link href="/dashboard" className="transition hover:text-white">Customer dashboard</Link></div></div>
      </div>
      <div className="border-t border-white/15 px-6 py-5 text-center text-xs text-[#a9c0b1]">© Fixora. Local help, made easy.</div>
    </footer>
  );
}
