import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type LocationRouteContext = {
  params: Promise<{ id: string }>;
};

type LocationRequest = {
  latitude?: unknown;
  longitude?: unknown;
  accuracyMeters?: unknown;
  headingDegrees?: unknown;
  speedMps?: unknown;
};

function isCoordinate(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function optionalNumber(value: unknown, min: number) {
  return value === undefined || value === null || (typeof value === "number" && Number.isFinite(value) && value >= min);
}

export async function GET(_request: Request, context: LocationRouteContext) {
  const { id } = await context.params;
  if (!id) return NextResponse.json({ error: "A booking ID is required." }, { status: 400 });

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return NextResponse.json({ error: "You must be signed in." }, { status: 401 });

    const { data, error } = await supabase
      .from("booking_locations")
      .select("id, booking_id, provider_id, latitude, longitude, accuracy_meters, heading_degrees, speed_mps, recorded_at")
      .eq("booking_id", id)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) return NextResponse.json({ error: "Unable to load provider location." }, { status: 500 });
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Location tracking is not configured yet." }, { status: 500 });
  }
}

export async function POST(request: Request, context: LocationRouteContext) {
  const { id } = await context.params;
  let body: LocationRequest;

  try {
    body = (await request.json()) as LocationRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!id || !isCoordinate(body.latitude, -90, 90) || !isCoordinate(body.longitude, -180, 180)) {
    return NextResponse.json({ error: "Valid latitude and longitude are required." }, { status: 400 });
  }

  if (
    !optionalNumber(body.accuracyMeters, 0) ||
    !optionalNumber(body.headingDegrees, 0) ||
    (typeof body.headingDegrees === "number" && body.headingDegrees > 360) ||
    !optionalNumber(body.speedMps, 0)
  ) {
    return NextResponse.json({ error: "Location metadata is invalid." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return NextResponse.json({ error: "You must be signed in." }, { status: 401 });

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id, provider_id, status")
      .eq("id", id)
      .maybeSingle();

    if (bookingError || !booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    if (booking.provider_id !== userData.user.id) return NextResponse.json({ error: "Only the assigned provider can share location." }, { status: 403 });
    if (booking.status !== "en_route" && booking.status !== "in_progress") return NextResponse.json({ error: "Location sharing is available only for active bookings." }, { status: 409 });

    const { data, error } = await supabase
      .from("booking_locations")
      .insert({
        booking_id: id,
        provider_id: userData.user.id,
        latitude: body.latitude,
        longitude: body.longitude,
        accuracy_meters: body.accuracyMeters,
        heading_degrees: body.headingDegrees,
        speed_mps: body.speedMps,
      })
      .select("id, booking_id, provider_id, latitude, longitude, accuracy_meters, heading_degrees, speed_mps, recorded_at")
      .single();

    if (error) return NextResponse.json({ error: "Unable to save provider location." }, { status: 400 });
    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Location tracking is not configured yet." }, { status: 500 });
  }
}
