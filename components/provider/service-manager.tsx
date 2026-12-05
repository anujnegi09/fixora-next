"use client";

import { FormEvent, useEffect, useState } from "react";

type ProviderService = {
  id: string;
  category: string;
  title: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_published: boolean;
};

export function ServiceManager() {
  const [services, setServices] = useState<ProviderService[]>([]);
  const [form, setForm] = useState({ category: "Plumbing", title: "", description: "", price: "", durationMinutes: "60" });
  const [pending, setPending] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/providers/services")
      .then(async (response) => {
        const result = (await response.json()) as { data?: ProviderService[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Unable to load services.");
        setServices(result.data ?? []);
      })
      .catch((fetchError: Error) => setError(fetchError.message))
      .finally(() => setPending(false));
  }, []);

  async function createService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    const response = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, price: Number(form.price), durationMinutes: Number(form.durationMinutes), isPublished: false }),
    });
    const result = (await response.json()) as { data?: ProviderService; error?: string };

    if (!response.ok || !result.data) {
      setError(result.error ?? "Unable to create service.");
      return;
    }

    setServices((current) => [result.data as ProviderService, ...current]);
    setForm({ category: "Plumbing", title: "", description: "", price: "", durationMinutes: "60" });
    setMessage("Draft service created. Publish it after verification.");
  }

  async function togglePublished(service: ProviderService) {
    setMessage("");
    setError("");
    const response = await fetch(`/api/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !service.is_published }),
    });
    const result = (await response.json()) as { data?: ProviderService; error?: string };

    if (!response.ok || !result.data) {
      setError(result.error ?? "Unable to update service.");
      return;
    }

    setServices((current) => current.map((item) => item.id === service.id ? { ...item, ...result.data } : item));
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <form onSubmit={createService} className="space-y-4 rounded-[28px] border border-[#dce4da] bg-white p-6 shadow-[0_20px_50px_rgba(23,63,52,0.08)]">
        <h2 className="text-2xl font-black">Create a service</h2>
        <p className="text-sm leading-6 text-[#6c8179]">New services start as drafts and remain private until you publish them.</p>
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none"><option>Plumbing</option><option>Electrical</option><option>Cleaning</option><option>Appliance care</option><option>Beauty & wellness</option></select>
        <input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Service title" className="w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none placeholder:text-[#8aa098]" />
        <textarea required minLength={20} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Describe what customers receive" rows={4} className="w-full resize-y rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none placeholder:text-[#8aa098]" />
        <div className="grid grid-cols-2 gap-3"><input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="Price (₹)" className="w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none placeholder:text-[#8aa098]" /><input required type="number" min="15" max="1440" value={form.durationMinutes} onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })} placeholder="Minutes" className="w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none placeholder:text-[#8aa098]" /></div>
        {error ? <p role="alert" className="rounded-xl bg-[#f9e5cf] px-3 py-2 text-sm font-bold text-[#a54f31]">{error}</p> : null}
        {message ? <p role="status" className="rounded-xl bg-[#e4eddc] px-3 py-2 text-sm font-bold text-[#3d6658]">{message}</p> : null}
        <button type="submit" className="rounded-full bg-[#e47d50] px-5 py-3 text-sm font-black text-white transition hover:bg-[#cf6840]">Save draft</button>
      </form>

      <section><div className="flex items-center justify-between"><h2 className="text-2xl font-black">Your services</h2><span className="text-sm text-[#8aa098]">{services.length} total</span></div>{pending ? <p className="mt-5 rounded-3xl bg-[#e4eddc] p-8 font-bold text-[#527067]">Loading your services...</p> : null}{!pending && services.length === 0 ? <p className="mt-5 rounded-3xl bg-[#e4eddc] p-8 text-sm text-[#527067]">Your saved services will appear here.</p> : null}<div className="mt-5 space-y-4">{services.map((service) => <article key={service.id} className="rounded-3xl border border-[#dce4da] bg-white p-5"><div className="flex items-start justify-between gap-4"><div><span className="text-xs font-black uppercase tracking-[0.15em] text-[#e47d50]">{service.category}</span><h3 className="mt-2 text-xl font-black">{service.title}</h3></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${service.is_published ? "bg-[#e4eddc] text-[#3d6658]" : "bg-[#f1eadc] text-[#8a6b38]"}`}>{service.is_published ? "Published" : "Draft"}</span></div><p className="mt-3 text-sm leading-6 text-[#6c8179]">{service.description}</p><div className="mt-5 flex items-center justify-between"><p className="font-black">₹{service.price} <span className="font-normal text-[#8aa098]">· {service.duration_minutes} min</span></p><button type="button" onClick={() => void togglePublished(service)} className="text-sm font-bold text-[#e47d50] hover:text-[#a54f31]">{service.is_published ? "Unpublish" : "Publish"}</button></div></article>)}</div></section>
    </div>
  );
}
