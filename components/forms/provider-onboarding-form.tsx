"use client";

import { FormEvent, useState } from "react";

import { LocationPicker, type LocationValue } from "@/components/map/location-picker";

export function ProviderOnboardingForm() {
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [status, setStatus] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setStatus(null);

    try {
      const response = await fetch("/api/providers/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio, serviceAreaAddress: location?.address, latitude: location?.latitude, longitude: location?.longitude }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        setStatus({ type: "error", text: result.error ?? "Unable to submit your profile." });
        return;
      }

      setStatus({ type: "success", text: "Your provider profile is submitted for verification." });
    } catch {
      setStatus({ type: "error", text: "Could not connect to Fixora. Please try again." });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-2xl space-y-5 rounded-3xl border border-[#dce4da] bg-white p-6 shadow-[0_20px_50px_rgba(23,63,52,0.08)] sm:p-8">
      <label className="block text-sm font-bold text-[#173f34]">
        Tell customers about your experience
        <textarea value={bio} onChange={(event) => setBio(event.target.value)} minLength={40} maxLength={2000} required rows={7} placeholder="What work do you do? How long have you been helping customers? What makes your service dependable?" className="mt-3 w-full resize-y rounded-2xl border border-[#cbd8cc] bg-[#f8f6f0] p-4 text-sm leading-6 text-[#173f34] outline-none transition placeholder:text-[#8aa098] focus:border-[#e47d50] focus:ring-2 focus:ring-[#f9e5cf]" />
        <span className="mt-2 block text-xs font-normal text-[#8aa098]">{bio.length}/2000 characters · Minimum 40 characters</span>
      </label>
      <LocationPicker value={location} onChange={setLocation} label="Where do you provide services?" />
      {status ? <p role={status.type === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${status.type === "error" ? "bg-[#f9e5cf] text-[#a54f31]" : "bg-[#e4eddc] text-[#3d6658]"}`}>{status.text}</p> : null}
      <button type="submit" disabled={pending} className="rounded-full bg-[#e47d50] px-6 py-3 text-sm font-black text-white transition hover:bg-[#cf6840] disabled:cursor-not-allowed disabled:opacity-60">{pending ? "Submitting..." : "Submit for verification"}</button>
    </form>
  );
}
