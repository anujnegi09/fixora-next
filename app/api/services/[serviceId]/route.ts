import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type ServiceRouteContext = {
  params: Promise<{ serviceId: string }>;
};

export async function GET(_request: Request, context: ServiceRouteContext) {
  const { serviceId } = await context.params;

  if (!serviceId) {
    return NextResponse.json({ error: "Service ID is required." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("services")
      .select(
        "id, provider_id, category, title, description, price, duration_minutes, created_at, updated_at",
      )
      .eq("id", serviceId)
      .eq("is_published", true)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: "Unable to load the service." },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Service details are not configured yet." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: ServiceRouteContext) {
  const { serviceId } = await context.params;
  let body: { isPublished?: unknown };

  try {
    body = (await request.json()) as { isPublished?: unknown };
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (typeof body.isPublished !== "boolean") {
    return NextResponse.json({ error: "isPublished must be a boolean." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    if (body.isPublished) {
      const { data: provider, error: providerError } = await supabase
        .from("provider_profiles")
        .select("verification_status")
        .eq("id", userData.user.id)
        .maybeSingle();

      if (providerError || provider?.verification_status !== "verified") {
        return NextResponse.json({ error: "Your provider profile must be verified before publishing." }, { status: 403 });
      }
    }

    const { data, error } = await supabase
      .from("services")
      .update({ is_published: body.isPublished })
      .eq("id", serviceId)
      .eq("provider_id", userData.user.id)
      .select("id, category, title, description, price, duration_minutes, is_published, updated_at")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Unable to update service." }, { status: 400 });
    }

    if (!data) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Service publishing is not configured yet." }, { status: 500 });
  }
}
