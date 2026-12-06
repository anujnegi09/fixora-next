"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";

import { signOut } from "@/app/(customer)/dashboard/actions";
import { AuthTrigger } from "@/components/auth/auth-trigger";
import { createClient } from "@/lib/supabase/browser";

function getInitials(user: User) {
  const name = user.user_metadata?.full_name ?? user.user_metadata?.name ?? user.email ?? "U";
  return name.split(/\s+/).map((part: string) => part[0]).join("").slice(0, 2).toUpperCase();
}

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    void supabase.auth.getUser().then(({ data }) => { if (active) setUser(data.user); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => { if (active) setUser(session?.user ?? null); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 shadow-[0_8px_30px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-6 px-6 lg:px-10">
          <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-black tracking-[-0.04em] text-slate-950"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f766e] text-lg text-white">✳</span>Fixora</Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex"><Link href="/services" className="transition hover:text-[#0f766e]">Find services</Link><Link href="/onboarding" className="transition hover:text-[#0f766e]">Become a provider</Link></nav>
          {user ? <button aria-label="Open account menu" className="flex items-center gap-2 rounded-full bg-teal-50 py-1 pl-1 pr-3 text-sm font-black text-[#0f766e] ring-1 ring-teal-100 transition hover:bg-teal-100" onClick={() => setMenuOpen(true)} type="button"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0f766e] text-white">{getInitials(user)}</span><span aria-hidden="true" className="text-base">☰</span></button> : <AuthTrigger className="rounded-full bg-[#0f766e] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#115e59]">Sign in</AuthTrigger>}
        </div>
      </header>
      {menuOpen ? <div className="fixed inset-0 z-[90] bg-slate-950/30 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setMenuOpen(false); }} role="presentation"><aside aria-label="Account menu" className="ml-auto flex h-full w-full max-w-sm flex-col bg-white p-6 shadow-2xl sm:p-8" role="dialog"><div className="flex items-center justify-between border-b border-slate-100 pb-6"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-sm font-black text-[#0f766e]">{user ? getInitials(user) : "U"}</div><div><p className="font-bold text-slate-950">My account</p><p className="max-w-48 truncate text-xs text-slate-500">{user?.email}</p></div></div><button aria-label="Close account menu" className="flex h-9 w-9 items-center justify-center rounded-full text-2xl text-slate-400 hover:bg-slate-100 hover:text-slate-950" onClick={() => setMenuOpen(false)} type="button">×</button></div><nav className="flex flex-1 flex-col gap-2 py-6 text-sm font-semibold text-slate-700"><Link href="/dashboard#profile" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 transition hover:bg-teal-50 hover:text-[#0f766e]">Profile</Link><Link href="/dashboard#bookings" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 transition hover:bg-teal-50 hover:text-[#0f766e]">My bookings</Link><Link href="/dashboard#settings" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 transition hover:bg-teal-50 hover:text-[#0f766e]">Settings</Link><Link href="/provider/services" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 transition hover:bg-teal-50 hover:text-[#0f766e]">Provider workspace</Link></nav><form action={signOut} className="border-t border-slate-100 pt-6"><button className="w-full rounded-xl border border-red-200 px-4 py-3 text-left text-sm font-bold text-red-600 transition hover:bg-red-50" type="submit">Log out</button></form></aside></div> : null}
    </>
  );
}
