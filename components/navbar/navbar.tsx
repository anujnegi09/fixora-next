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

function BellIcon() {
  return <svg aria-hidden="true" className="h-4.75 w-4.75" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 1-5.714 0M18 8.25a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>;
}

function ChevronIcon() {
  return <svg aria-hidden="true" className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" /></svg>;
}

function UserIcon() {
  return <svg aria-hidden="true" className="h-4.25 w-4.25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6.75a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.25a7.5 7.5 0 0 1 15 0" /></svg>;
}

function CalendarIcon() {
  return <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3.75 8.25h16.5M5.25 5.25h13.5a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5v-12a1.5 1.5 0 0 1 1.5-1.5Z" /></svg>;
}

export function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAuthenticated = Boolean(user);
  const notificationCount = 0;

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUser(data.user);
        setAuthChecked(true);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const firstName = user?.user_metadata?.full_name?.toString().split(" ")[0] ?? "Account";

  return (
    <header className="sticky top-3 z-50 mx-3 rounded-2xl border border-white/70 bg-white/55 shadow-[0_12px_36px_rgba(15,23,42,0.08)] backdrop-blur-2xl sm:mx-5 lg:mx-8">
      <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-black tracking-[-0.04em] text-slate-950"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f766e]/90 text-lg text-white shadow-sm">✳</span>Fixora</Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex"><Link href="/services" className="rounded-xl px-3 py-2 transition hover:bg-white/70 hover:text-[#0f766e]">Find services</Link><Link href="/onboarding" className="rounded-xl px-3 py-2 transition hover:bg-white/70 hover:text-[#0f766e]">Become a provider</Link></nav>
        <div className="app-nav-actions flex items-center gap-2">
          {!authChecked ? <div className="h-10 w-28 animate-pulse rounded-xl bg-[#eadfd3]/60" aria-hidden="true" /> : isAuthenticated ? <>
            <Link href="/dashboard#notifications" className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-white/75 hover:text-[#0f766e]" aria-label="Notifications"><BellIcon />{notificationCount > 0 ? <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{notificationCount > 9 ? "9+" : notificationCount}</span> : null}</Link>
            <div className="relative hidden sm:block"><button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/65 p-1.5 pr-3 transition hover:border-teal-200 hover:bg-white/85 hover:shadow-sm" aria-expanded={profileOpen}><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-[#0f766e]">{getInitials(user as User) || <UserIcon />}</span><span className="max-w-24 truncate text-sm font-semibold text-slate-700">{firstName}</span><ChevronIcon /></button>{profileOpen ? <div className="absolute right-0 top-14 w-60 rounded-2xl border border-white/80 bg-white/90 p-2 shadow-xl backdrop-blur-xl"><div className="border-b border-slate-100 px-3 py-3"><p className="truncate text-sm font-bold text-slate-900">{user?.user_metadata?.full_name ?? "My account"}</p><p className="truncate text-xs text-slate-500">{user?.email}</p></div><Link href="/dashboard#profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><UserIcon /> Profile</Link><Link href="/dashboard#bookings" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"><CalendarIcon /> My bookings</Link><Link href="/dashboard#settings" onClick={() => setProfileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Settings</Link><Link href="/provider/services" onClick={() => setProfileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Provider workspace</Link><form action={signOut} className="mt-1 border-t border-slate-100 pt-1"><button type="submit" className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50">Sign out</button></form></div> : null}</div>
          </> : <div className="hidden items-center gap-2 sm:flex"><AuthTrigger className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-white/75">Log in</AuthTrigger><AuthTrigger className="rounded-xl bg-[#0f766e]/90 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-[#115e59]">Get started</AuthTrigger></div>}
          <button type="button" onClick={() => setMobileOpen((open) => !open)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/45 text-slate-700 transition hover:bg-white/80 md:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"}>{mobileOpen ? "×" : "☰"}</button>
        </div>
      </div>
      {mobileOpen ? <div className="border-t border-white/70 bg-white/45 px-5 pb-5 pt-3 backdrop-blur-xl md:hidden"><nav className="flex flex-col gap-1"><Link href="/services" onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white/75 hover:text-[#0f766e]">Find services</Link><Link href="/onboarding" onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white/75 hover:text-[#0f766e]">Become a provider</Link>{isAuthenticated ? <><Link href="/dashboard#bookings" onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white/75">My bookings</Link><Link href="/dashboard#profile" onClick={() => setMobileOpen(false)} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white/75">Profile</Link></> : <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/70 pt-3"><AuthTrigger className="rounded-xl border border-slate-200 bg-white/70 px-4 py-3 text-center text-sm font-bold text-slate-700">Log in</AuthTrigger><AuthTrigger className="rounded-xl bg-[#0f766e] px-4 py-3 text-center text-sm font-bold text-white">Get started</AuthTrigger></div>}</nav></div> : null}
    </header>
  );
}
