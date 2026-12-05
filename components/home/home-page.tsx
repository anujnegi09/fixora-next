"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";

import { createClient } from "@/lib/supabase/browser";

const categories = [
  { name: "Home repair", detail: "Plumbing, electrical & more", icon: "⌁", tone: "bg-[#e8f0df]" },
  { name: "Cleaning", detail: "Fresh spaces, less effort", icon: "✦", tone: "bg-[#f9e5cf]" },
  { name: "Appliance care", detail: "Quick fixes at home", icon: "◒", tone: "bg-[#f2e5bd]" },
  { name: "Beauty & wellness", detail: "Care that comes to you", icon: "✺", tone: "bg-[#eadff0]" },
];

const services = [
  { category: "Plumbing", title: "Tap & pipe repair", price: "From ₹299", color: "#dcead5" },
  { category: "Electrical", title: "Switchboard repair", price: "From ₹249", color: "#f8dfbd" },
  { category: "Cleaning", title: "Deep home cleaning", price: "From ₹799", color: "#efe0e8" },
];

function ArrowUpRight() {
  return <span aria-hidden="true" className="text-lg leading-none">↗</span>;
}

export function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const visibleServices = useMemo(
    () => services.filter((service) => `${service.category} ${service.title}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    void supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUserEmail(data.user?.email ?? null);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useLayoutEffect(() => {
    const context = gsap.context(() => {
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro
        .from(".home-nav", { y: -24, opacity: 0, duration: 0.7 })
        .from(".hero-copy > *", { y: 32, opacity: 0, duration: 0.7, stagger: 0.1 }, "-=0.35")
        .from(".hero-art", { scale: 0.88, opacity: 0, duration: 0.9 }, "-=0.55")
        .from(".hero-float", { y: 18, opacity: 0, duration: 0.6, stagger: 0.15 }, "-=0.45")
        .from(".category-card", { y: 24, opacity: 0, duration: 0.55, stagger: 0.08 }, "-=0.25");

      gsap.to(".hero-orbit", {
        rotation: 360,
        duration: 24,
        repeat: -1,
        ease: "none",
      });
      gsap.to(".hero-spark", {
        y: -10,
        rotation: 8,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, pageRef);

    return () => context.revert();
  }, []);

  return (
    <div ref={pageRef} className="min-h-screen overflow-hidden bg-[#f8f6f0] text-[#173f34]">
      <header className="home-nav mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-[-0.04em]">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#173f34] text-lg text-[#f8c36a]">✳</span>
          Fixora
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-[#527067] md:flex">
          <Link href="/services" className="transition hover:text-[#173f34]">Services</Link>
          <a href="#how-it-works" className="transition hover:text-[#173f34]">How it works</a>
          <a href="#why-fixora" className="transition hover:text-[#173f34]">Why Fixora</a>
        </nav>
        <Link href={userEmail ? "/dashboard" : "/login"} className="rounded-full border border-[#b7c8bc] px-5 py-2.5 text-sm font-bold transition hover:border-[#173f34] hover:bg-[#173f34] hover:text-white">
          {userEmail ? "Profile" : "Sign in"}
        </Link>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-[1.02fr_0.98fr] lg:px-10 lg:pb-28 lg:pt-16">
          <div className="hero-copy max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e6eee1] px-4 py-2 text-sm font-bold text-[#3d6658]">
              <span className="h-2 w-2 rounded-full bg-[#e47d50]" />
              Local help, made easy in Dehradun
            </div>
            <h1 className="max-w-xl text-5xl font-black leading-[0.98] tracking-[-0.07em] sm:text-7xl">
              Your home, <span className="text-[#e47d50]">sorted.</span>
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-8 text-[#527067]">
              Find trusted local professionals for the things that keep life moving. Simple booking, clear pricing, and help that arrives when you need it.
            </p>

            <div className="mt-9 flex max-w-xl items-center gap-3 rounded-[20px] border border-[#d3ddd2] bg-white p-2 shadow-[0_16px_40px_rgba(23,63,52,0.08)]">
              <span className="pl-3 text-xl text-[#e47d50]">⌕</span>
              <input
                aria-label="Search services"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="What do you need help with?"
                className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm font-medium text-[#173f34] outline-none placeholder:text-[#8aa098]"
              />
              <Link href="/services" className="rounded-[14px] bg-[#e47d50] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#cf6840]">Search</Link>
            </div>
            <div className="mt-5 flex items-center gap-2 text-sm text-[#6c8179]"><span className="text-[#e47d50]">⌖</span> Serving Dehradun and nearby areas</div>
          </div>

          <div className="hero-art relative mx-auto h-[420px] w-full max-w-[520px] sm:h-[500px]">
            <div className="absolute inset-[8%] rounded-[45%] bg-[#e4eddc]" />
            <div className="hero-orbit absolute inset-[14%] rounded-[45%] border border-dashed border-[#a8c0a5]" />
            <div className="absolute left-[16%] top-[14%] rounded-full bg-[#f6c66f] px-4 py-2 text-xs font-black text-[#173f34] shadow-lg">NEARBY & TRUSTED</div>
            <div className="absolute left-[15%] top-[27%] h-48 w-48 rounded-[42%] rounded-br-[70%] bg-[#e47d50] sm:h-56 sm:w-56" />
            <div className="absolute bottom-[13%] right-[12%] h-52 w-52 rounded-[48%] rounded-tl-[70%] bg-[#173f34] sm:h-64 sm:w-64" />
            <div className="absolute left-[25%] top-[24%] flex h-56 w-56 rotate-[-7deg] flex-col justify-between rounded-[30px] bg-[#fffdf8] p-6 shadow-[0_25px_60px_rgba(23,63,52,0.18)] sm:h-64 sm:w-64">
              <div className="flex items-center justify-between"><span className="text-2xl">✳</span><span className="rounded-full bg-[#e6eee1] px-3 py-1 text-[10px] font-black tracking-wider text-[#3d6658]">FIXORA</span></div>
              <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8aa098]">Today’s little win</p><p className="mt-2 text-2xl font-black leading-tight tracking-[-0.05em]">A better day starts at home.</p></div>
            </div>
            <div className="hero-float absolute bottom-[11%] left-[3%] rounded-2xl bg-white px-4 py-3 shadow-[0_14px_30px_rgba(23,63,52,0.13)]"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f8dfbd]">✓</span><div><p className="text-xs font-bold text-[#173f34]">Verified helpers</p><p className="text-[11px] text-[#799087]">Ready near you</p></div></div></div>
            <div className="hero-float hero-spark absolute right-[3%] top-[27%] flex h-14 w-14 items-center justify-center rounded-[18px] bg-[#f6c66f] text-2xl shadow-lg">✦</div>
          </div>
        </section>

        <section id="services" className="bg-[#173f34] px-6 py-20 text-[#f8f6f0] lg:px-10 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#f6c66f]">Start with what you need</p><h2 className="mt-3 text-4xl font-black tracking-[-0.06em] sm:text-5xl">Good help is closer<br className="hidden sm:block" /> than you think.</h2></div><p className="max-w-xs text-sm leading-6 text-[#b8cec0]">Browse everyday services from local professionals who care about doing the job well.</p></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((category) => <a key={category.name} href="#popular" className={`category-card group rounded-[24px] p-5 text-[#173f34] ${category.tone} transition hover:-translate-y-1 hover:shadow-xl`}><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/70 text-2xl">{category.icon}</span><h3 className="mt-10 text-lg font-black">{category.name}</h3><p className="mt-1 text-sm text-[#527067]">{category.detail}</p><span className="mt-5 flex items-center gap-2 text-sm font-bold opacity-70 transition group-hover:gap-3">Explore <ArrowUpRight /></span></a>)}
            </div>
          </div>
        </section>

        <section id="popular" className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
          <div className="flex items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Popular near you</p><h2 className="mt-3 text-4xl font-black tracking-[-0.06em]">A few places to start.</h2></div><span className="hidden text-sm font-bold text-[#6c8179] sm:block">Dehradun · Updated today</span></div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {visibleServices.length ? visibleServices.map((service) => <article key={service.title} className="group rounded-[24px] border border-[#dce4da] bg-white p-4 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(23,63,52,0.09)]"><div className="flex h-40 items-end rounded-[18px] p-5" style={{ backgroundColor: service.color }}><span className="rounded-full bg-white/75 px-3 py-1 text-xs font-black text-[#3d6658]">{service.category}</span></div><div className="px-1 pb-1 pt-5"><h3 className="text-lg font-black">{service.title}</h3><div className="mt-2 flex items-center justify-between text-sm text-[#6c8179]"><span>{service.price}</span><span className="font-bold text-[#e47d50] transition group-hover:translate-x-1">View service ↗</span></div></div></article>) : <p className="rounded-2xl bg-white p-8 text-[#527067]">No matching services yet. Try “cleaning”, “plumbing”, or “electrical”.</p>}
          </div>
        </section>

        <section id="how-it-works" className="border-t border-[#e0e6db] bg-[#f1eadc] px-6 py-20 lg:px-10"><div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center"><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">How Fixora works</p><h2 className="mt-3 max-w-md text-4xl font-black tracking-[-0.06em]">From “I need help” to “all sorted.”</h2><Link href="/login" className="mt-8 inline-flex rounded-full bg-[#173f34] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#285a4b]">Get started <span className="ml-2">↗</span></Link></div><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-3xl bg-white p-5"><span className="text-3xl font-black text-[#e47d50]">01</span><h3 className="mt-10 font-black">Tell us what you need</h3><p className="mt-2 text-sm leading-6 text-[#6c8179]">Choose a service and share your preferred time.</p></div><div className="rounded-3xl bg-[#e4eddc] p-5"><span className="text-3xl font-black text-[#173f34]">02</span><h3 className="mt-10 font-black">Meet your helper</h3><p className="mt-2 text-sm leading-6 text-[#527067]">We connect you with a trusted local professional.</p></div><div className="rounded-3xl bg-[#f6c66f] p-5"><span className="text-3xl font-black text-[#173f34]">03</span><h3 className="mt-10 font-black">Get it sorted</h3><p className="mt-2 text-sm leading-6 text-[#527067]">Track the booking and get on with your day.</p></div></div></div></section>
      </main>

      <footer id="why-fixora" className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-8 text-sm text-[#6c8179] sm:flex-row sm:items-center sm:justify-between lg:px-10"><p className="font-bold text-[#173f34]">Fixora · Local help, made easy.</p><p>Built for Dehradun, with care.</p></footer>
    </div>
  );
}
