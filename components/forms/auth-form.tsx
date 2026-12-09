"use client";

import { useActionState, useState } from "react";

import {
  authenticate,
  signInWithOAuth,
  type AuthActionState,
} from "@/app/(public)/login/actions";

const initialState: AuthActionState = {};

type AuthFormProps = {
  next: string;
};

export function AuthForm({ next }: AuthFormProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [state, formAction, pending] = useActionState(
    authenticate,
    initialState,
  );
  const [oauthState, oauthAction, oauthPending] = useActionState(
    signInWithOAuth,
    initialState,
  );

  const isSignup = mode === "signup";
  const error = state.error ?? oauthState.error;

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-5">
      <input name="mode" type="hidden" value={mode} />
      <input name="next" type="hidden" value={next} />

      <div className="grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm font-medium">
        <button
          className={`rounded-md px-3 py-2 transition ${
            !isSignup ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-600"
          }`}
          onClick={() => setMode("login")}
          type="button"
        >
          Sign in
        </button>
        <button
          className={`rounded-md px-3 py-2 transition ${
            isSignup ? "bg-white text-zinc-950 shadow-sm" : "text-zinc-600"
          }`}
          onClick={() => setMode("signup")}
          type="button"
        >
          Create account
        </button>
      </div>

      <label className="block text-sm font-medium text-zinc-800">
        Email
        <input
          autoComplete="email"
          className="mt-2 h-11 w-full rounded-lg border border-zinc-300 px-3 text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
      </label>

      <label className="block text-sm font-medium text-zinc-800">
        Password
        <input
          autoComplete={isSignup ? "new-password" : "current-password"}
          className="mt-2 h-11 w-full rounded-lg border border-zinc-300 px-3 text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          minLength={8}
          name="password"
          placeholder="At least 8 characters"
          required
          type="password"
        />
      </label>

      {state.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}

      {state.message ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          {state.message}
        </p>
      ) : null}

      <button
        className="h-11 w-full rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
      </button>

      </form>

      <div className="relative py-1">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-zinc-200" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-zinc-500">or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(["google", "github"] as const).map((provider) => (
          <form action={oauthAction} key={provider}>
            
            <input name="next" type="hidden" value={next} />
            <input name="provider" type="hidden" value={provider} />
            <button
              className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={oauthPending || pending}
              type="submit"
            >
              {oauthPending ? "Please wait…" : provider === "google" ? "Google" : "GitHub"}
            </button>
          </form>
        ))}
      </div>

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
