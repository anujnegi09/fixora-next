import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 3) return NextResponse.json({ results: [] });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(query)}`, {
      headers: { "User-Agent": "Fixora/0.1 location search" },
      next: { revalidate: 60 },
    });
    if (!response.ok) return NextResponse.json({ error: "Search unavailable." }, { status: 502 });
    return NextResponse.json({ results: await response.json() });
  } catch {
    return NextResponse.json({ error: "Search unavailable." }, { status: 502 });
  }
}
