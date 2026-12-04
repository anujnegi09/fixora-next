"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  message?: string;
};

export type OAuthProvider = "google" | "github";

function getField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function getSafeRedirectPath(formData: FormData): string {
  const next = getField(formData, "next");
  return next.startsWith("/") ? next : "/";
}

export async function signInWithOAuth(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const provider = getField(formData, "provider") as OAuthProvider;
  const nextPath = getSafeRedirectPath(formData);

  if (provider !== "google" && provider !== "github") {
    return { error: "That sign-in provider is not available." };
  }

  let oauthUrl: string;

  try {
    const requestHeaders = await headers();
    const origin =
      requestHeaders.get("origin") ??
      `${requestHeaders.get("x-forwarded-proto") ?? "http"}://${requestHeaders.get("host") ?? "localhost:3000"}`;
    const supabase = await createClient();
    const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });

    if (error || !data.url) {
      return { error: error?.message ?? "Unable to start social sign-in." };
    }

    oauthUrl = data.url;
  } catch {
    return {
      error: "Social sign-in is not configured for this provider yet.",
    };
  }

  redirect(oauthUrl);
}

export async function authenticate(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const mode = getField(formData, "mode");
  const email = getField(formData, "email");
  const password = getField(formData, "password");
  const nextPath = getSafeRedirectPath(formData);

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  try {
    const supabase = await createClient();

    if (mode === "signup") {
      const requestHeaders = await headers();
      const origin = requestHeaders.get("origin") ?? "http://localhost:3000";
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error) {
        return { error: error.message };
      }

      return {
        message: "Account created. Check your email to confirm your address.",
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: "Unable to sign in with those credentials." };
    }
  } catch {
    return {
      error: "Authentication is not configured yet. Add the Supabase environment variables first.",
    };
  }

  redirect(nextPath);
}
