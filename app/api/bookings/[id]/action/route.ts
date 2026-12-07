import { NextResponse } from "next/server";

import {
  bookingActions,
  canTransition,
  transitionBooking,
  type BookingAction,
  type BookingRole,
  type BookingStatus,
} from "@/lib/domain/booking";
import { createClient } from "@/lib/supabase/server";

type ActionRouteContext = {
  params: Promise<{ id: string }>;
};

type ActionRequest = {
  action?: unknown;
};

function isBookingAction(value: unknown): value is BookingAction {
  return typeof value === "string" && bookingActions.includes(value as BookingAction);
}

function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && [
    "requested",
    "accepted",
    "en_route",
    "in_progress",
    "completed",
    "declined",
    "expired",
    "cancelled",
  ].includes(value);
}

export async function POST(request: Request, context: ActionRouteContext) {
  const { id } = await context.params;
  let body: ActionRequest;

  try {
    body = (await request.json()) as ActionRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!id || !isBookingAction(body.action)) {
    return NextResponse.json(
      { error: "A valid booking ID and action are required." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "You must be signed in to update a booking." },
        { status: 401 },
      );
    }

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .select("id, status, customer_id, provider_id")
      .eq("id", id)
      .maybeSingle();

    if (bookingError || !booking) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const isProvider = booking.provider_id === userData.user.id;
    const isCustomer = booking.customer_id === userData.user.id;
    let role: BookingRole | null = null;

    if (isProvider) {
      const { data: provider, error: providerError } = await supabase
        .from("provider_profiles")
        .select("verification_status")
        .eq("id", userData.user.id)
        .maybeSingle();

      if (providerError || provider?.verification_status !== "verified") {
        return NextResponse.json({ error: "Provider verification is required for this action." }, { status: 403 });
      }

      role = "provider";
    } else if (isCustomer) {
      role = "customer";
    }

    if (
      !role ||
      !isBookingStatus(booking.status) ||
      !canTransition(booking.status, body.action, role)
    ) {
      return NextResponse.json(
        { error: "You are not allowed to perform that action." },
        { status: 403 },
      );
    }

    const nextBooking = transitionBooking(
      { id: booking.id, status: booking.status },
      body.action,
      role,
    );

    const { data, error } = await supabase
      .from("bookings")
      .update({ status: nextBooking.status })
      .eq("id", id)
      .select(
        "id, customer_id, provider_id, service_id, status, starts_at, ends_at, updated_at",
      )
      .single();

    if (error) {
      return NextResponse.json(
        { error: "The booking could not be updated." },
        { status: 409 },
      );
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Booking actions are not configured yet." },
      { status: 500 },
    );
  }
}
