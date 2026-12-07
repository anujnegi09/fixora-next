"use client";

import { FormEvent, useMemo, useState } from "react";

import { AuthTrigger } from "@/components/auth/auth-trigger";
import { LocationPicker, type LocationValue } from "@/components/map/location-picker";

type BookingPanelProps = { serviceId: string; providerId: string; price: number; durationMinutes: number };

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

export function BookingPanel({ serviceId, providerId, price, durationMinutes }: BookingPanelProps) {
  const [bookingType, setBookingType] = useState<"instant" | "scheduled">("scheduled");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [notes, setNotes] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const minimumDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    if (!location?.address || location.latitude === undefined || location.longitude === undefined) {
      setMessage({ type: "error", text: "Choose your service location on the map or use your current location." });
      return;
    }
    const startsAt = bookingType === "instant" ? new Date() : new Date(`${bookingDate}T${bookingTime}`);
    if (Number.isNaN(startsAt.getTime()) || (bookingType === "scheduled" && (!bookingDate || !bookingTime))) {
      setMessage({ type: "error", text: "Choose a valid date and time for your booking." });
      return;
    }
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);
    setPending(true);
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ serviceId, providerId, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), serviceAddress: location.address, latitude: location.latitude, longitude: location.longitude, idempotencyKey: crypto.randomUUID(), notes }) });
      const result = (await response.json()) as { data?: { id: string }; error?: string };
      if (!response.ok) {
        setMessage({ type: "error", text: response.status === 401 ? "Sign in before confirming your booking." : result.error ?? "Unable to create this booking." });
        return;
      }
      setMessage({ type: "success", text: `Booking request ${result.data?.id ? "submitted" : "created"}. The provider will respond shortly.` });
    } catch {
      setMessage({ type: "error", text: "Could not connect to Fixora. Please try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <aside className="rounded-3xl border border-[#dce4da] bg-white p-6 shadow-[0_20px_50px_rgba(23,63,52,0.08)] lg:sticky lg:top-28">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-[#e47d50]">Book this service</p><h2 className="mt-2 text-2xl font-black tracking-[-0.04em]">Booking details</h2><p className="mt-2 text-sm leading-6 text-[#6c8179]">Choose a time and tell us where the provider should come.</p></div><span className="rounded-full bg-[#e4eddc] px-3 py-1.5 text-xs font-black text-[#3d6658]">{durationMinutes} min</span></div>
      <form onSubmit={submit} className="mt-6 space-y-5">
        <fieldset><legend className="mb-3 text-sm font-bold text-[#527067]">Booking type</legend><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"><button type="button" onClick={() => setBookingType("instant")} className={`rounded-2xl border p-4 text-left transition ${bookingType === "instant" ? "border-[#e47d50] bg-[#fff7ed]" : "border-[#dce4da] hover:bg-[#f8f6f0]"}`}><span className="text-xl">⚡</span><span className="mt-2 block text-sm font-black">Instant booking</span><span className="mt-1 block text-xs text-[#8aa098]">Request help now</span></button><button type="button" onClick={() => setBookingType("scheduled")} className={`rounded-2xl border p-4 text-left transition ${bookingType === "scheduled" ? "border-[#0f766e] bg-teal-50" : "border-[#dce4da] hover:bg-[#f8f6f0]"}`}><span className="text-xl">📅</span><span className="mt-2 block text-sm font-black">Schedule it</span><span className="mt-1 block text-xs text-[#8aa098]">Choose date and time</span></button></div></fieldset>
        {bookingType === "scheduled" ? <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-bold text-[#527067]">Date<input required type="date" min={minimumDate} value={bookingDate} onChange={(event) => setBookingDate(event.target.value)} className="mt-2 w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm font-normal text-[#173f34] outline-none focus:border-[#e47d50]" />{bookingDate ? <span className="mt-1 block text-xs font-normal text-[#8aa098]">{formatDate(bookingDate)}</span> : null}</label><label className="text-sm font-bold text-[#527067]">Time<input required type="time" value={bookingTime} onChange={(event) => setBookingTime(event.target.value)} className="mt-2 w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm font-normal text-[#173f34] outline-none focus:border-[#e47d50]" /></label></div> : <div className="rounded-2xl bg-[#fff7ed] px-4 py-3 text-sm text-[#a54f31]">The provider will receive an immediate service request.</div>}
        <LocationPicker value={location} onChange={setLocation} label="Where should we come?" />
        <label className="block text-sm font-bold text-[#527067]">Additional notes <span className="font-normal text-[#8aa098]">(optional)</span><textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Anything the provider should know?" className="mt-2 w-full resize-none rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] p-3 text-sm font-normal text-[#173f34] outline-none focus:border-[#e47d50]" /></label>
        {message ? <div role={message.type === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${message.type === "error" ? "bg-[#fff7ed] text-[#a54f31]" : "bg-[#e4eddc] text-[#3d6658]"}`}>{message.text}</div> : null}
        <div className="border-t border-[#edf1eb] pt-5"><div className="flex items-center justify-between"><span className="text-sm text-[#6c8179]">Service price</span><span className="text-2xl font-black">₹{price}</span></div></div>
        <button type="submit" disabled={pending} className="w-full rounded-full bg-[#e47d50] px-5 py-3.5 text-sm font-black text-white shadow-[0_10px_25px_rgba(228,125,80,0.22)] transition hover:bg-[#cf6840] disabled:cursor-not-allowed disabled:opacity-60">{pending ? "Submitting..." : "Confirm booking"}</button>
        {message?.text.includes("Sign in") ? <AuthTrigger next={`/services/${serviceId}`} className="w-full rounded-full border border-[#cbd8cc] px-5 py-3.5 text-center text-sm font-black text-[#173f34] transition hover:bg-[#f8f6f0]">Sign in to continue</AuthTrigger> : null}
        <p className="text-center text-xs text-[#8aa098]">You can review the request before the provider accepts it.</p>
      </form>
    </aside>
  );
}
