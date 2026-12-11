"use client";

import { useEffect, useRef, useState } from "react";

type ProviderLocationTrackerProps = {
  bookingId: string;
  status: string;
  onStatusChange: (status: string) => void;
};

export function ProviderLocationTracker({ bookingId, status, onStatusChange }: ProviderLocationTrackerProps) {
  const watchId = useRef<number | null>(null);
  const lastSent = useRef(0);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  async function changeStatus(action: "start" | "arrive" | "complete") {
    const response = await fetch(`/api/bookings/${bookingId}/action`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const result = (await response.json()) as { data?: { status: string }; error?: string };
    if (!response.ok || !result.data) throw new Error(result.error ?? "Unable to update booking.");
    onStatusChange(result.data.status);
    return result.data.status;
  }

  async function sendLocation(position: GeolocationPosition) {
    const now = Date.now();
    if (now - lastSent.current < 5000) return;
    lastSent.current = now;
    const response = await fetch(`/api/bookings/${bookingId}/location`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy, headingDegrees: position.coords.heading, speedMps: position.coords.speed }) });
    if (!response.ok) {
      const result = (await response.json()) as { error?: string };
      throw new Error(result.error ?? "Unable to share your location.");
    }
    setMessage(`Location shared at ${new Date().toLocaleTimeString()}.`);
  }

  function startSharing() {
    if (!navigator.geolocation) {
      setMessage("Location sharing is not supported by this browser.");
      return;
    }
    setMessage("Requesting location permission...");
    watchId.current = navigator.geolocation.watchPosition((position) => { void sendLocation(position).catch((error: Error) => setMessage(error.message)); }, () => setMessage("Location permission was denied."), { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
    setSharing(true);
  }

  function stopSharing() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setSharing(false);
    setMessage("Location sharing stopped on this device.");
  }

  async function handleStart() {
    try {
      if (status === "accepted") await changeStatus("start");
      startSharing();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to start the booking.");
    }
  }

  return <div className="mt-4 rounded-2xl bg-[#f8f6f0] p-4"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-black ${sharing ? "bg-[#e4eddc] text-[#3d6658]" : "bg-white text-[#8aa098]"}`}>{sharing ? "Sharing live location" : "Location not sharing"}</span>{status === "accepted" || status === "en_route" ? <button type="button" onClick={() => void handleStart()} className="rounded-full bg-[#e47d50] px-4 py-2 text-xs font-black text-white">{status === "accepted" ? "Start route" : "Start sharing"}</button> : null}{sharing ? <button type="button" onClick={stopSharing} className="rounded-full border border-[#cbd8cc] px-4 py-2 text-xs font-bold text-[#527067]">Stop sharing</button> : null}{status === "en_route" ? <button type="button" onClick={() => void changeStatus("arrive").catch((error: Error) => setMessage(error.message))} className="rounded-full border border-[#0f766e] px-4 py-2 text-xs font-bold text-[#0f766e]">Mark arrived</button> : null}{status === "in_progress" ? <button type="button" onClick={() => void changeStatus("complete").catch((error: Error) => setMessage(error.message))} className="rounded-full bg-[#173f34] px-4 py-2 text-xs font-bold text-white">Complete job</button> : null}</div>{message ? <p className="mt-3 text-xs text-[#527067]" role="status">{message}</p> : null}</div>;
}
