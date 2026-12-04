"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Service = {
  id: string;
  provider_id: string;
  category: string;
  title: string;
  description: string | null;
  price: number;
  duration_minutes: number;
};

const categories = ["All", "Plumbing", "Electrical", "Cleaning", "Appliance care"];

export function ServiceBrowser({ initialSearch = "" }: { initialSearch?: string }) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("All");
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ limit: "50" });

    if (search.trim()) {
      params.set("search", search.trim());
    }

    if (category !== "All") {
      params.set("category", category);
    }

    fetch(`/api/services?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load services.");
        }

        return response.json() as Promise<{ data: Service[] }>;
      })
      .then((result) => {
        setError("");
        setServices(result.data);
      })
      .catch((fetchError: Error) => {
        if (fetchError.name !== "AbortError") {
          setError(fetchError.message);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [category, search]);

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#173f34]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-[-0.04em]">
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#173f34] text-lg text-[#f8c36a]">✳</span>
          Fixora
        </Link>
        <Link href="/login" className="rounded-full border border-[#b7c8bc] px-5 py-2.5 text-sm font-bold transition hover:border-[#173f34] hover:bg-[#173f34] hover:text-white">Sign in</Link>
      </header>

      <main className="mx-auto max-w-7xl px-6 pb-24 pt-10 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Services in Dehradun</p>
          <h1 className="mt-3 text-5xl font-black tracking-[-0.07em] sm:text-6xl">Find the right help.</h1>
          <p className="mt-5 text-lg leading-8 text-[#527067]">Browse trusted local services for your home, your routine, and the little jobs that keep your day moving.</p>
        </div>

        <div className="mt-10 flex max-w-2xl items-center gap-3 rounded-[20px] border border-[#d3ddd2] bg-white p-2 shadow-[0_16px_40px_rgba(23,63,52,0.08)]">
          <span className="pl-3 text-xl text-[#e47d50]">⌕</span>
          <input aria-label="Search services" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search plumbing, cleaning, repairs..." className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm font-medium outline-none placeholder:text-[#8aa098]" />
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
          {categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition ${category === item ? "bg-[#173f34] text-white" : "border border-[#cbd8cc] bg-white text-[#527067] hover:border-[#173f34] hover:text-[#173f34]"}`}>{item}</button>)}
        </div>

        {loading ? <div className="mt-12 rounded-3xl bg-[#e4eddc] p-10 text-center font-bold text-[#527067]">Finding local services...</div> : null}
        {error ? <div className="mt-12 rounded-3xl bg-[#f9e5cf] p-10 text-center font-bold text-[#a54f31]">{error}</div> : null}
        {!loading && !error && services.length === 0 ? <div className="mt-12 rounded-3xl bg-[#e4eddc] p-10 text-center"><p className="text-xl font-black">No services are live yet.</p><p className="mt-2 text-sm text-[#527067]">Once verified providers publish services, they will appear here.</p></div> : null}

        {!loading && !error && services.length > 0 ? <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{services.map((service) => <article key={service.id} className="rounded-[24px] border border-[#dce4da] bg-white p-4 transition hover:-translate-y-1 hover:shadow-[0_20px_40px_rgba(23,63,52,0.09)]"><div className="flex h-36 items-end rounded-[18px] bg-[#e4eddc] p-5"><span className="rounded-full bg-white/80 px-3 py-1 text-xs font-black text-[#3d6658]">{service.category}</span></div><div className="px-1 pb-1 pt-5"><h2 className="text-xl font-black">{service.title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-[#6c8179]">{service.description ?? "Reliable local help, delivered with care."}</p><div className="mt-5 flex items-center justify-between"><div><p className="text-lg font-black">₹{service.price}</p><p className="text-xs text-[#8aa098]">{service.duration_minutes} min</p></div><Link href={`/services/${service.id}`} className="rounded-full bg-[#e47d50] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#cf6840]">View service</Link></div></div></article>)}</div> : null}
      </main>
    </div>
  );
}
