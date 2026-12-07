"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";

export type LocationValue = {
  address: string;
  latitude?: number;
  longitude?: number;
};

type LocationPickerProps = {
  value?: LocationValue | null;
  onChange: (value: LocationValue) => void;
  label?: string;
};

type SearchResult = {
  display_name: string;
  lat: string;
  lon: string;
};

const DEFAULT_CENTER: [number, number] = [30.3165, 78.0322];

async function reverseGeocode(latitude: number, longitude: number) {
  const response = await fetch(
    `/api/geocoding/reverse?lat=${latitude}&lon=${longitude}`,
  );
  if (!response.ok) throw new Error("Unable to find an address for that location.");
  const result = (await response.json()) as { address?: string };
  return result.address ?? `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

export function LocationPicker({
  value,
  onChange,
  label = "Service location",
}: LocationPickerProps) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void import("leaflet").then((L) => {
      if (cancelled || !mapElement.current || mapRef.current) return;

      const initial: [number, number] = value?.latitude !== undefined && value.longitude !== undefined
        ? [value.latitude, value.longitude]
        : DEFAULT_CENTER;
      const map = L.map(mapElement.current).setView(initial, value ? 15 : 11);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      map.on("click", (event) => {
        void selectCoordinates(event.latlng.lat, event.latlng.lng);
      });
      mapRef.current = map;

      if (value) {
        markerRef.current = L.marker(initial, { draggable: true }).addTo(map);
        markerRef.current.on("dragend", () => {
          const position = markerRef.current?.getLatLng();
          if (position) void selectCoordinates(position.lat, position.lng);
        });
      }
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is intentionally created once; value changes are handled by selectCoordinates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectCoordinates(latitude: number, longitude: number, address?: string) {
    const L = await import("leaflet");
    const map = mapRef.current;
    if (!map) return;

    setPending(true);
    setStatus("Finding the address...");
    try {
      const resolvedAddress = address ?? (await reverseGeocode(latitude, longitude));
      if (!markerRef.current) {
        markerRef.current = L.marker([latitude, longitude], { draggable: true }).addTo(map);
        markerRef.current.on("dragend", () => {
          const position = markerRef.current?.getLatLng();
          if (position) void selectCoordinates(position.lat, position.lng);
        });
      } else {
        markerRef.current.setLatLng([latitude, longitude]);
      }
      map.setView([latitude, longitude], Math.max(map.getZoom(), 15));
      onChange({ address: resolvedAddress, latitude, longitude });
      setStatus("Location selected. You can drag the marker to adjust it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to select this location.");
    } finally {
      setPending(false);
    }
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setStatus("Location is not supported by this browser. Enter an address manually.");
      return;
    }

    setPending(true);
    setStatus("Requesting your current location...");
    navigator.geolocation.getCurrentPosition(
      (position) => void selectCoordinates(position.coords.latitude, position.coords.longitude),
      () => {
        setPending(false);
        setStatus("Location permission was denied or unavailable. Enter an address manually.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function searchAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (search.trim().length < 3) return;
    setPending(true);
    setStatus("Searching for that address...");
    try {
      const response = await fetch(`/api/geocoding/search?q=${encodeURIComponent(search.trim())}`);
      if (!response.ok) throw new Error("Address search is unavailable right now.");
      const result = (await response.json()) as { results: SearchResult[] };
      setSearchResults(result.results);
      setStatus(result.results.length ? "Select an address from the results." : "No matching address found.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to search for that address.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label className="text-sm font-bold text-[#173f34]">{label}</label>
        <button type="button" onClick={useCurrentLocation} disabled={pending} className="text-sm font-bold text-[#e47d50] hover:text-[#a54f31] disabled:opacity-50">
          Use my current location
        </button>
      </div>
      <form onSubmit={searchAddress} className="flex gap-2">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search an address or landmark" className="min-w-0 flex-1 rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none focus:border-[#e47d50]" />
        <button type="submit" disabled={pending} className="rounded-xl bg-[#173f34] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Search</button>
      </form>
      {searchResults.length ? <div className="space-y-1 rounded-xl border border-[#dce4da] bg-white p-2">{searchResults.map((result) => <button key={`${result.lat}-${result.lon}`} type="button" onClick={() => { setSearchResults([]); void selectCoordinates(Number(result.lat), Number(result.lon), result.display_name); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[#527067] hover:bg-[#e4eddc]">{result.display_name}</button>)}</div> : null}
      <div ref={mapElement} className="h-72 overflow-hidden rounded-2xl border border-[#cbd8cc]" aria-label="Interactive location map" />
      <input required value={value?.address ?? ""} onChange={(event) => onChange({ address: event.target.value, latitude: value?.latitude, longitude: value?.longitude })} placeholder="Or enter the full address manually" className="w-full rounded-xl border border-[#cbd8cc] bg-[#f8f6f0] px-3 py-3 text-sm outline-none focus:border-[#e47d50]" />
      <p className="text-xs text-[#8aa098]" role="status">{status || "Click the map, search, or use your current location."}</p>
    </div>
  );
}
