import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/forms/sign-out-button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard | Fixora",
  description: "Your Fixora customer dashboard.",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/?auth=login&next=/dashboard");
  }

  return (
    <main className="min-h-screen bg-white px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4" id="profile">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
              Fixora Dehradun
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950">
              Customer dashboard
            </h1>
          </div>
          <SignOutButton />
        </header>

        <section className="mt-10 grid gap-4 sm:grid-cols-3" id="bookings">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-sm font-medium text-zinc-500">Signed in as</p>
            <p className="mt-2 truncate text-sm text-zinc-950">{user.email}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-sm font-medium text-zinc-500">Bookings</p>
            <p className="mt-2 text-2xl font-semibold text-zinc-950">0</p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-sm font-medium text-zinc-500">Location</p>
            <p className="mt-2 text-sm text-zinc-950">Dehradun</p>
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center" id="settings">
          <h2 className="text-lg font-semibold text-zinc-950">
            Your local services will appear here
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-600">
            Search and booking features will be connected after the Supabase
            migration is applied.
          </p>
        </section>
      </div>
    </main>
  );
}
