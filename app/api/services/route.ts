import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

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
