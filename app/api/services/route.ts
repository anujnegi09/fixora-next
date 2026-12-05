import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type ServiceRequest = {
  category?: unknown;
  title?: unknown;
  description?: unknown;
  price?: unknown;
  durationMinutes?: unknown;
  isPublished?: unknown;
};

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

function getLimit(value: string | null): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_LIMIT);
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get("category")?.trim();
  const search = searchParams.get("search")?.trim();
  const limit = getLimit(searchParams.get("limit"));

  try {
    const supabase = await createClient();
    let query = supabase
      .from("services")
      .select(
        "id, provider_id, category, title, description, price, duration_minutes, created_at",
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (category) {
      query = query.eq("category", category);
    }

    if (search) {
      const escapedSearch = search.replace(/[%_,]/g, " ");
      query = query.or(
        `title.ilike.%${escapedSearch}%,description.ilike.%${escapedSearch}%`,
      );
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json(
        { error: "Unable to load services." },
        { status: 500 },
      );
    }

    return NextResponse.json({ data, meta: { limit } });
  } catch {
    return NextResponse.json(
      { error: "Service search is not configured yet." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: ServiceRequest;

  try {
    body = (await request.json()) as ServiceRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const category = typeof body.category === "string" ? body.category.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : null;
  const price = typeof body.price === "number" ? body.price : Number(body.price);
  const durationMinutes = typeof body.durationMinutes === "number" ? body.durationMinutes : Number(body.durationMinutes);
  const isPublished = body.isPublished === true;

  if (!category || !title || !Number.isFinite(price) || price < 0 || !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 1440) {
    return NextResponse.json(
      { error: "Category, title, a non-negative price, and a duration between 15 and 1440 minutes are required." },
      { status: 400 },
    );
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json({ error: "You must be signed in to create a service." }, { status: 401 });
    }

    const { data: provider, error: providerError } = await supabase
      .from("provider_profiles")
      .select("id, verification_status")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (providerError || !provider) {
      return NextResponse.json({ error: "Complete provider onboarding before creating services." }, { status: 403 });
    }

    if (isPublished && provider.verification_status !== "verified") {
      return NextResponse.json({ error: "Your service can be published after provider verification." }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("services")
      .insert({
        provider_id: userData.user.id,
        category,
        title,
        description,
        price,
        duration_minutes: durationMinutes,
        is_published: isPublished,
      })
      .select("id, provider_id, category, title, description, price, duration_minutes, is_published, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: "Unable to create service." }, { status: 400 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Service management is not configured yet." }, { status: 500 });
  }
}
