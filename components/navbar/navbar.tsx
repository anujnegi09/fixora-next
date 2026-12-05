import Link from "next/link";

import { AuthTrigger } from "@/components/auth/auth-trigger";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-[#dce4da]/80 bg-[#f8f6f0]/95 shadow-[0_8px_24px_rgba(23,63,52,0.06)] backdrop-blur">
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-10">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-black tracking-[-0.04em] text-[#173f34]">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#173f34] text-lg text-[#f8c36a]">✳</span>
          Fixora
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-bold text-[#527067] md:flex">
          <Link href="/services" className="transition hover:text-[#173f34]">Find services</Link>
          <Link href="/onboarding" className="transition hover:text-[#173f34]">Become a provider</Link>
        </nav>
        <AuthTrigger className="rounded-full border border-[#b7c8bc] px-4 py-2.5 text-sm font-bold text-[#173f34] transition hover:border-[#173f34] hover:bg-[#173f34] hover:text-white sm:px-5">Sign in</AuthTrigger>
      </div>
    </header>
  );
}
