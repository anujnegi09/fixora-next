import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProviderVerification } from "@/components/admin/provider-verification";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Provider verification | Fixora",
  description: "Review Fixora provider applications.",
};

export default async function ProviderVerificationPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    redirect("/?auth=login&next=/verification");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    redirect("/");
  }

  return (
    <main className="min-h-screen bg-[#f8f6f0] px-6 py-10 text-[#173f34] lg:px-10 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Admin workspace</p>
        <h1 className="mt-3 text-5xl font-black tracking-[-0.07em]">Provider verification.</h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-[#527067]">Review applications before providers publish services to Fixora customers.</p>
        <ProviderVerification />
      </div>
    </main>
  );
}
