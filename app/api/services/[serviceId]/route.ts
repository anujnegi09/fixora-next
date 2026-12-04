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
