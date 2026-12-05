import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ServiceManager } from "@/components/provider/service-manager";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your services | Fixora",
  description: "Create and manage Fixora provider services.",
};

export default async function ProviderServicesPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    redirect("/?auth=login&next=/provider/services");
  }

  return (
    <main className="min-h-screen bg-[#f8f6f0] px-6 py-10 text-[#173f34] lg:px-10 lg:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Provider workspace</p>
        <h1 className="mt-3 text-5xl font-black tracking-[-0.07em]">Your services.</h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-[#527067]">Create clear, helpful listings for customers looking for trusted local support.</p>
        <ServiceManager />
      </div>
    </main>
  );
}
