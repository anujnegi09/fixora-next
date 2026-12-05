import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProviderOnboardingForm } from "@/components/forms/provider-onboarding-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Become a Fixora provider",
  description: "Submit your provider profile for Fixora verification.",
};

export default async function ProviderOnboardingPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    redirect("/?auth=login&next=/onboarding");
  }

  return (
    <main className="min-h-screen bg-[#f8f6f0] px-6 py-10 text-[#173f34] lg:px-10 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#e47d50]">Provider onboarding</p>
        <h1 className="mt-3 max-w-2xl text-5xl font-black tracking-[-0.07em]">Turn your local skill into a Fixora service.</h1>
        <p className="mt-5 max-w-xl text-lg leading-8 text-[#527067]">Tell us about your experience. Our team will review your profile before you publish services for customers in Dehradun.</p>
        <ProviderOnboardingForm />
      </div>
    </main>
  );
}
