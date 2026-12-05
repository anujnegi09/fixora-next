import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

type DecisionContext = {
  params: Promise<{ id: string }>;
};

type DecisionRequest = {
  decision?: unknown;
  reason?: unknown;
};

export async function POST(request: Request, context: DecisionContext) {
  const { id } = await context.params;
  let body: DecisionRequest;

  try {
    body = (await request.json()) as DecisionRequest;
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const decision = body.decision;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";

  if (!id || (decision !== "verified" && decision !== "rejected")) {
    return NextResponse.json({ error: "A valid provider and decision are required." }, { status: 400 });
  }

  if (decision === "rejected" && reason.length < 10) {
    return NextResponse.json({ error: "Add a rejection reason of at least 10 characters." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json({ error: "Admin access is required." }, { status: 401 });
    }

    const { data: adminProfile, error: adminError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (adminError || adminProfile?.role !== "admin") {
      return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
    }

    const { data, error } = await supabase
      .from("provider_profiles")
      .update({
        verification_status: decision,
        verification_reason: decision === "rejected" ? reason : null,
      })
      .eq("id", id)
      .eq("verification_status", "pending")
      .select("id, verification_status, verification_reason, updated_at")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Unable to update provider verification." }, { status: 400 });
    }

    if (!data) {
      return NextResponse.json({ error: "Pending provider application not found." }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Provider verification is not configured yet." }, { status: 500 });
  }
}
