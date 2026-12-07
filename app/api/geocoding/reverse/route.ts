import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latitude = Number(params.get("lat"));
  const longitude = Number(params.get("lon"));
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return NextResponse.json({ error: "Valid coordinates are required." }, { status: 400 });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`, {
      headers: { "User-Agent": "Fixora/0.1 location search" },
      next: { revalidate: 60 },
    });
    if (!response.ok) return NextResponse.json({ error: "Reverse geocoding unavailable." }, { status: 502 });
    const result = (await response.json()) as { display_name?: string };
    return NextResponse.json({ address: result.display_name ?? "" });
  } catch {
    return NextResponse.json({ error: "Reverse geocoding unavailable." }, { status: 502 });
  }
}
