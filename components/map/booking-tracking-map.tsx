"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";

import { createClient } from "@/lib/supabase/browser";

type LocationPoint = { latitude: number; longitude: number; accuracy_meters: number | null; recorded_at: string };

export function BookingTrackingMap({ bookingId }: { bookingId: string }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [latest, setLatest] = useState<LocationPoint | null>(null);
  const [message, setMessage] = useState("Waiting for the provider to start sharing location.");

  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    void import("leaflet").then((L) => {
      if (cancelled || !mapElement.current) return;
      const map = L.map(mapElement.current).setView([30.3165, 78.0322], 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      mapRef.current = map;
      void fetch(`/api/bookings/${bookingId}/location`).then((response) => response.json()).then((result: { data?: LocationPoint }) => { if (result.data) setLatest(result.data); });
      const supabase = createClient();
      channel = supabase.channel(`booking-location-${bookingId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "booking_locations", filter: `booking_id=eq.${bookingId}` }, (payload) => setLatest(payload.new as LocationPoint)).subscribe();
    });
    return () => { cancelled = true; if (channel) void channel.unsubscribe(); mapRef.current?.remove(); mapRef.current = null; markerRef.current = null; };
  }, [bookingId]);

  useEffect(() => {
    if (!latest || !mapRef.current) return;
    void import("leaflet").then((L) => {
      if (!mapRef.current || !latest) return;
      const position: [number, number] = [latest.latitude, latest.longitude];
      if (!markerRef.current) markerRef.current = L.marker(position).addTo(mapRef.current);
      else markerRef.current.setLatLng(position);
      mapRef.current.setView(position, Math.max(mapRef.current.getZoom(), 15));
      setMessage(`Provider location updated ${new Date(latest.recorded_at).toLocaleTimeString()}.`);
    });
  }, [latest]);

  return <div><div ref={mapElement} className="h-96 overflow-hidden rounded-3xl border border-[#cbd8cc]" aria-label="Provider tracking map" /><p className="mt-3 text-sm text-[#527067]" role="status">{message}</p></div>;
}
