import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { BookingTrackingMap } from "@/components/map/booking-tracking-map";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Track your provider | Fixora" };

export default async function BookingTrackingPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect(`/?auth=login&next=/tracking/${bookingId}`);
  const { data: booking } = await supabase.from("bookings").select("id, status, service_address, starts_at").eq("id", bookingId).maybeSingle();
  if (!booking) notFound();

  return <main className="min-h-screen bg-[#f8f6f0] px-6 py-10 text-[#173f34] lg:px-10"><div className="mx-auto max-w-5xl"><p className="text-sm font-black uppercase tracking-[0.2em] text-[#e47d50]">Live booking</p><h1 className="mt-3 text-4xl font-black tracking-[-0.06em]">Track your provider.</h1><p className="mt-4 text-lg text-[#527067]">{booking.status === "en_route" ? "Your provider is on the way." : "The map will update when your provider starts sharing location."}</p><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.35fr]"><BookingTrackingMap bookingId={booking.id} /><aside className="h-fit rounded-3xl border border-[#dce4da] bg-white p-6"><p className="text-xs font-black uppercase tracking-wider text-[#8aa098]">Service address</p><p className="mt-2 font-bold">{booking.service_address}</p><p className="mt-6 text-xs font-black uppercase tracking-wider text-[#8aa098]">Booking status</p><p className="mt-2 rounded-full bg-teal-50 px-3 py-2 text-center text-sm font-black capitalize text-[#0f766e]">{booking.status.replace("_", " ")}</p></aside></div></div></main>;
}
