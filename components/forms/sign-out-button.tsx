"use client";

import { useFormStatus } from "react-dom";

import { signOut } from "@/app/(customer)/dashboard/actions";

function SignOutSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={pending}
      type="submit"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <SignOutSubmitButton />
    </form>
  );
}
