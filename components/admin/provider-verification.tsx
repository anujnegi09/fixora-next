"use client";

import { useEffect, useState } from "react";

type ProviderApplication = {
  id: string;
  verification_status: "pending" | "verified" | "rejected";
  verification_reason: string | null;
  bio: string | null;
  created_at: string;
};

export function ProviderVerification() {
  const [applications, setApplications] = useState<ProviderApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/admin/providers?status=pending")
      .then(async (response) => {
        const result = (await response.json()) as { data?: ProviderApplication[]; error?: string };

        if (!response.ok) {
          throw new Error(result.error ?? "Unable to load applications.");
        }

        if (active) {
          setApplications(result.data ?? []);
          setLoading(false);
        }
      })
      .catch((fetchError: Error) => {
        if (active) {
          setError(fetchError.message);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function decide(id: string, decision: "verified" | "rejected") {
    const reason = decision === "rejected" ? window.prompt("Why is this application rejected?") ?? "" : "";

    if (decision === "rejected" && reason.trim().length < 10) {
      setError("A rejection reason must be at least 10 characters.");
      return;
    }

    const response = await fetch(`/api/admin/providers/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, reason }),
    });
    const result = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(result.error ?? "Unable to update provider verification.");
      return;
    }

    setApplications((current) => current.filter((application) => application.id !== id));
  }

  if (loading) {
    return <p className="mt-8 rounded-3xl bg-[#e4eddc] p-8 font-bold text-[#527067]">Loading provider applications...</p>;
  }

  return (
    <div className="mt-8 space-y-5">
      {error ? <p role="alert" className="rounded-2xl bg-[#f9e5cf] px-4 py-3 text-sm font-bold text-[#a54f31]">{error}</p> : null}
      {applications.length === 0 ? <div className="rounded-3xl bg-[#e4eddc] p-8"><p className="text-xl font-black">No pending applications.</p><p className="mt-2 text-sm text-[#527067]">New provider submissions will appear here.</p></div> : null}
      {applications.map((application) => <article key={application.id} className="rounded-3xl border border-[#dce4da] bg-white p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e47d50]">Provider application</p><p className="mt-2 text-xs text-[#8aa098]">User ID: {application.id}</p></div><p className="text-xs text-[#8aa098]">Submitted {new Date(application.created_at).toLocaleDateString()}</p></div><p className="mt-6 max-w-3xl whitespace-pre-wrap text-sm leading-7 text-[#527067]">{application.bio}</p><div className="mt-6 flex gap-3"><button type="button" onClick={() => void decide(application.id, "verified")} className="rounded-full bg-[#173f34] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#285a4b]">Approve provider</button><button type="button" onClick={() => void decide(application.id, "rejected")} className="rounded-full border border-[#e47d50] px-5 py-2.5 text-sm font-bold text-[#a54f31] transition hover:bg-[#f9e5cf]">Reject</button></div></article>)}
    </div>
  );
}
