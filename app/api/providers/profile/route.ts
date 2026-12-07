import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type ProviderProfileRequest = {
  bio?: unknown;
  serviceAreaAddress?: unknown;
  latitude?: unknown;
  longitude?: unknown;
};

function isCoordinate(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

async function getAuthenticatedUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { supabase, user: null };
  }

  return { supabase, user: data.user };
}

export async function GET() {
  try {
    const { supabase, user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("provider_profiles")
      .select("id, verification_status, verification_reason, bio, service_area_address, rating_average, rating_count, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Unable to load provider profile." }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Provider onboarding is not configured yet." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: ProviderProfileRequest;

  try {
    body = (await request.json()) as ProviderProfileRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const bio = typeof body.bio === "string" ? body.bio.trim() : "";

  if (bio.length < 40 || bio.length > 2000) {
    return NextResponse.json(
      { error: "Tell customers about your experience in 40 to 2000 characters." },
      { status: 400 },
    );
  }

  const hasLocation = typeof body.serviceAreaAddress === "string" && body.serviceAreaAddress.trim().length > 0;
  const hasCoordinates = body.latitude !== undefined || body.longitude !== undefined;
  const latitude = isCoordinate(body.latitude, -90, 90) ? body.latitude : undefined;
  const longitude = isCoordinate(body.longitude, -180, 180) ? body.longitude : undefined;
  if (hasCoordinates && (latitude === undefined || longitude === undefined)) {
    return NextResponse.json({ error: "Choose a valid service location on the map." }, { status: 400 });
  }

  try {
    const { supabase, user } = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    const { data: existing, error: existingError } = await supabase
      .from("provider_profiles")
      .select("id, verification_status")
      .eq("id", user.id)
      .maybeSingle();

    if (existingError) {
      return NextResponse.json({ error: "Unable to load provider profile." }, { status: 500 });
    }

    const result = existing
      ? await supabase
          .from("provider_profiles")
          .update({ bio, ...(hasLocation ? { service_area_address: body.serviceAreaAddress, ...(hasCoordinates ? { service_area_location: `POINT(${longitude} ${latitude})` } : {}) } : {}) })
          .eq("id", user.id)
          .select("id, verification_status, verification_reason, bio, service_area_address, rating_average, rating_count, updated_at")
          .single()
      : await supabase
          .from("provider_profiles")
          .insert({ id: user.id, bio, ...(hasLocation ? { service_area_address: body.serviceAreaAddress, ...(hasCoordinates ? { service_area_location: `POINT(${longitude} ${latitude})` } : {}) } : {}) })
          .select("id, verification_status, verification_reason, bio, service_area_address, rating_average, rating_count, created_at, updated_at")
          .single();

    if (result.error) {
      return NextResponse.json({ error: "Unable to save provider profile." }, { status: 400 });
    }

    return NextResponse.json({ data: result.data }, { status: existing ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: "Provider onboarding is not configured yet." }, { status: 500 });
  }
}
