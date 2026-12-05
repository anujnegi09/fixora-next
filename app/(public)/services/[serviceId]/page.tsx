import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AuthTrigger } from "@/components/auth/auth-trigger";
import { createClient } from "@/lib/supabase/server";

type ServiceDetailPageProps = {
  params: Promise<{ serviceId: string }>;
};

async function getService(serviceId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("services")
    .select("id, provider_id, category, title, description, price, duration_minutes")
    .eq("id", serviceId)
    .eq("is_published", true)
    .maybeSingle();

  return data;
}

export async function generateMetadata({ params }: ServiceDetailPageProps): Promise<Metadata> {
  const { serviceId } = await params;
  const service = await getService(serviceId);

  return {
    title: service ? `${service.title} | Fixora` : "Service not found | Fixora",
    description: service?.description ?? "Browse trusted local services in Dehradun.",
  };
}

export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
  const { serviceId } = await params;
  const service = await getService(serviceId);

  if (!service) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#f8f6f0] px-6 py-8 text-[#173f34] lg:px-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/services" className="text-sm font-bold text-[#527067] hover:text-[#173f34]">← Back to services</Link>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
      <div className="flex min-h-90 flex-col justify-between rounded-3xl bg-[#e4eddc] p-8 sm:p-12"><span className="w-fit rounded-full bg-white/80 px-4 py-2 text-sm font-black text-[#3d6658]">{service.category}</span><div><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Fixora service</p><h1 className="mt-3 text-5xl font-black tracking-[-0.07em]">{service.title}</h1></div></div>
          <div><p className="text-lg leading-8 text-[#527067]">{service.description ?? "Reliable local help, delivered with care."}</p><div className="mt-8 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#8aa098]">Starting from</p><p className="mt-2 text-2xl font-black">₹{service.price}</p></div><div className="rounded-2xl bg-[#f6c66f] p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#527067]">Duration</p><p className="mt-2 text-2xl font-black">{service.duration_minutes} min</p></div></div><AuthTrigger next={`/services/${service.id}`} className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#e47d50] px-6 py-4 text-sm font-black text-white transition hover:bg-[#cf6840]">Book this service <span className="ml-2">↗</span></AuthTrigger><p className="mt-3 text-center text-xs text-[#8aa098]">You can browse freely. Sign in is required to book.</p></div>
        </div>
      </div>
    </main>
  );
}
