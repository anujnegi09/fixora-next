import { NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

async function getAdminClient() {
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return { supabase, authorized: false, status: 401 };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return { supabase, authorized: false, status: 403 };
  }

  return { supabase, authorized: true, status: 200 };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, authorized, status } = await getAdminClient();

    if (!authorized) {
      return NextResponse.json({ error: "Admin access is required." }, { status });
    }

    const verificationStatus = request.nextUrl.searchParams.get("status") ?? "pending";
    const allowedStatuses = ["pending", "verified", "rejected"];

    if (!allowedStatuses.includes(verificationStatus)) {
      return NextResponse.json({ error: "Invalid verification status." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("provider_profiles")
      .select("id, verification_status, verification_reason, bio, rating_average, rating_count, created_at, updated_at")
      .eq("verification_status", verificationStatus)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: "Unable to load provider applications." }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Admin provider review is not configured yet." }, { status: 500 });
  }
}
