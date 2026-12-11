"use client";

import { useEffect, useState } from "react";

import { ProviderLocationTracker } from "@/components/provider/provider-location-tracker";

type Booking = { id: string; status: string; starts_at: string; ends_at: string; service_address: string };

export function ProviderJobBoard() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/bookings").then(async (response) => {
      const result = (await response.json()) as { data?: Booking[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Unable to load jobs.");
      setBookings((result.data ?? []).filter((booking) => ["requested", "accepted", "en_route", "in_progress"].includes(booking.status)));
    }).catch((fetchError: Error) => setError(fetchError.message)).finally(() => setLoading(false));
  }, []);

  async function performAction(bookingId: string, action: "accept" | "decline") {
    const response = await fetch(`/api/bookings/${bookingId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const result = (await response.json()) as { data?: { status: string }; error?: string };
    if (!response.ok || !result.data) {
      throw new Error(result.error ?? "Unable to update this booking.");
    }
    setBookings((current) => current.map((item) => item.id === bookingId ? { ...item, status: result.data?.status ?? item.status } : item));
  }

  if (loading) return <p className="mt-8 rounded-3xl bg-[#e4eddc] p-8 font-bold text-[#527067]">Loading your jobs...</p>;
  if (error) return <p className="mt-8 rounded-3xl bg-[#fff7ed] p-8 font-bold text-[#a54f31]">{error}</p>;
  if (!bookings.length) return <p className="mt-8 rounded-3xl bg-[#e4eddc] p-8 text-[#527067]">No active jobs yet.</p>;

  return <div className="mt-8 space-y-5">{bookings.map((booking) => <article key={booking.id} className="rounded-3xl border border-[#dce4da] bg-white p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-black uppercase tracking-wider text-[#0f766e]">{booking.status.replace("_", " ")}</span><h2 className="mt-3 text-xl font-black">Job at {booking.service_address}</h2><p className="mt-2 text-sm text-[#8aa098]">Starts {new Date(booking.starts_at).toLocaleString()}</p></div>{booking.status !== "requested" ? <a href={`/tracking/${booking.id}`} className="rounded-full border border-[#cbd8cc] px-4 py-2 text-sm font-bold text-[#173f34]">Open tracking</a> : null}</div>{booking.status === "requested" ? <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={() => void performAction(booking.id, "accept").catch((actionError: Error) => setError(actionError.message))} className="rounded-full bg-[#173f34] px-5 py-2.5 text-sm font-bold text-white">Accept request</button><button type="button" onClick={() => void performAction(booking.id, "decline").catch((actionError: Error) => setError(actionError.message))} className="rounded-full border border-[#e47d50] px-5 py-2.5 text-sm font-bold text-[#a54f31]">Decline</button></div> : <ProviderLocationTracker bookingId={booking.id} status={booking.status} onStatusChange={(status) => setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status } : item))} />}</article>)}</div>;
}
