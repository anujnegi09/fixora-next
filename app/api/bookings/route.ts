import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type BookingRequest = {
  serviceId?: unknown;
  providerId?: unknown;
  startsAt?: unknown;
  endsAt?: unknown;
  serviceAddress?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  idempotencyKey?: unknown;
};

export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status");

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "You must be signed in to view bookings." },
        { status: 401 },
      );
    }

    let query = supabase
      .from("bookings")
      .select(
        "id, customer_id, provider_id, service_id, status, starts_at, ends_at, service_address, created_at, updated_at",
      )
      .order("starts_at", { ascending: false });

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: "Unable to load bookings." },
        { status: 500 },
      );
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Booking service is not configured yet." },
      { status: 500 },
    );
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidCoordinate(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

export async function POST(request: Request) {
  let body: BookingRequest;

  try {
    body = (await request.json()) as BookingRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    !isNonEmptyString(body.serviceId) ||
    !isNonEmptyString(body.providerId) ||
    !isNonEmptyString(body.startsAt) ||
    !isNonEmptyString(body.endsAt) ||
    !isNonEmptyString(body.serviceAddress) ||
    !isNonEmptyString(body.idempotencyKey) ||
    !isValidCoordinate(body.latitude, -90, 90) ||
    !isValidCoordinate(body.longitude, -180, 180)
  ) {
    return NextResponse.json(
      {
        error:
          "serviceId, providerId, startsAt, endsAt, serviceAddress, coordinates, and idempotencyKey are required.",
      },
      { status: 400 },
    );
  }

  const startsAt = new Date(body.startsAt);
  const endsAt = new Date(body.endsAt);

  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(endsAt.getTime()) ||
    endsAt <= startsAt
  ) {
    return NextResponse.json(
      { error: "endsAt must be later than startsAt." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "You must be signed in to create a booking." },
        { status: 401 },
      );
    }

    const { data, error } = await supabase
      .from("bookings")
      .insert({
        customer_id: userData.user.id,
        provider_id: body.providerId,
        service_id: body.serviceId,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        service_address: body.serviceAddress.trim(),
        service_location: `POINT(${body.longitude} ${body.latitude})`,
        idempotency_key: body.idempotencyKey,
      })
      .select(
        "id, customer_id, provider_id, service_id, status, starts_at, ends_at, service_address, created_at",
      )
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This booking request has already been submitted." },
          { status: 409 },
        );
      }

      if (error.code === "23P01") {
        return NextResponse.json(
          { error: "The provider is already booked for that time." },
          { status: 409 },
        );
      }

      return NextResponse.json(
        { error: "Unable to create the booking." },
        { status: 400 },
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Booking service is not configured yet." },
      { status: 500 },
    );
  }
}
