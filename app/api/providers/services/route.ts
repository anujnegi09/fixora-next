import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json({ error: "You must be signed in." }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("services")
      .select("id, category, title, description, price, duration_minutes, is_published, created_at, updated_at")
      .eq("provider_id", userData.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Unable to load your services." }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Provider services are not configured yet." }, { status: 500 });
  }
}
