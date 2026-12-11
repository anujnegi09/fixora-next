import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProviderJobBoard } from "@/components/provider/provider-job-board";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Provider jobs | Fixora", description: "Manage active Fixora jobs and provider location sharing." };

export default async function ProviderJobsPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/?auth=login&next=/jobs");
  return <main className="min-h-screen bg-[#f8f6f0] px-6 py-10 text-[#173f34] lg:px-10 lg:py-16"><div className="mx-auto max-w-5xl"><p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Provider workspace</p><h1 className="mt-3 text-5xl font-black tracking-[-0.07em]">Your active jobs.</h1><p className="mt-5 max-w-xl text-lg leading-8 text-[#527067]">Keep customers updated while you travel to an accepted booking.</p><ProviderJobBoard /></div></main>;
}
