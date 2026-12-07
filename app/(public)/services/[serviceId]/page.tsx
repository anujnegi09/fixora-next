import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BookingPanel } from "@/components/booking/booking-panel";
import { createClient } from "@/lib/supabase/server";

type ServiceDetailPageProps = { params: Promise<{ serviceId: string }> };

async function getService(serviceId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("services").select("id, provider_id, category, title, description, price, duration_minutes").eq("id", serviceId).eq("is_published", true).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: ServiceDetailPageProps): Promise<Metadata> {
  const service = await getService((await params).serviceId);
  return { title: service ? `${service.title} | Fixora` : "Service not found | Fixora", description: service?.description ?? "Browse trusted local services in Dehradun." };
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  const service = await getService((await params).serviceId);
  if (!service) notFound();

  return (
    <main className="min-h-screen bg-[#f8f6f0] px-6 py-8 text-[#173f34] lg:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/services" className="text-sm font-bold text-[#527067] transition hover:text-[#173f34]">← Back to services</Link>
        <header className="mt-10 max-w-3xl"><p className="text-sm font-black uppercase tracking-[0.2em] text-[#e47d50]">Fixora service</p><h1 className="mt-3 text-4xl font-black tracking-[-0.07em] sm:text-6xl">Book reliable local help.</h1><p className="mt-4 text-lg leading-8 text-[#527067]">Review the service, choose a time, and tell your provider exactly where to come.</p></header>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-start">
          <section className="space-y-5">
            <div className="rounded-3xl bg-[#e4eddc] p-8 sm:p-12"><span className="rounded-full bg-white/80 px-4 py-2 text-sm font-black text-[#3d6658]">{service.category}</span><h2 className="mt-16 text-4xl font-black tracking-[-0.06em] sm:text-5xl">{service.title}</h2><p className="mt-5 max-w-xl text-lg leading-8 text-[#527067]">{service.description ?? "Reliable local help, delivered with care."}</p></div>
            <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl bg-white p-5"><p className="text-xs font-black uppercase tracking-wider text-[#8aa098]">Starting from</p><p className="mt-2 text-2xl font-black">₹{service.price}</p></div><div className="rounded-2xl bg-[#f6c66f] p-5"><p className="text-xs font-black uppercase tracking-wider text-[#527067]">Duration</p><p className="mt-2 text-2xl font-black">{service.duration_minutes} min</p></div><div className="rounded-2xl bg-white p-5"><p className="text-xs font-black uppercase tracking-wider text-[#8aa098]">Availability</p><p className="mt-2 text-sm font-black text-[#3d6658]">Local provider</p></div></div>
            <div className="rounded-3xl border border-[#dce4da] bg-white p-6 sm:p-8"><p className="text-xs font-black uppercase tracking-[0.18em] text-[#e47d50]">How it works</p><div className="mt-5 grid gap-5 sm:grid-cols-3"><div><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e4eddc] font-black text-[#3d6658]">1</span><p className="mt-3 text-sm font-black">Choose a time</p><p className="mt-1 text-sm leading-6 text-[#6c8179]">Book now or schedule ahead.</p></div><div><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fff7ed] font-black text-[#a54f31]">2</span><p className="mt-3 text-sm font-black">Share your location</p><p className="mt-1 text-sm leading-6 text-[#6c8179]">Use GPS, search, or tap the map.</p></div><div><span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 font-black text-[#0f766e]">3</span><p className="mt-3 text-sm font-black">Provider confirms</p><p className="mt-1 text-sm leading-6 text-[#6c8179]">Track the request from your bookings.</p></div></div></div>
          </section>
          <BookingPanel serviceId={service.id} providerId={service.provider_id} price={Number(service.price)} durationMinutes={service.duration_minutes} />
        </div>
      </div>
    </main>
  );
}
