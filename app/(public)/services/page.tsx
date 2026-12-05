import type { Metadata } from "next";
import { Suspense } from "react";

import { ServiceBrowser } from "@/components/services/service-browser";

export const metadata: Metadata = {
  title: "Services in Dehradun | Fixora",
  description: "Browse trusted local services in Dehradun.",
};

type ServicesSearchParams = Promise<{ search?: string | string[] }>;

export default function ServicesPage({
  searchParams,
}: {
  searchParams: ServicesSearchParams;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f6f0] p-10 text-[#527067]">Loading services...</div>}>
      <ServicesResults searchParams={searchParams} />
    </Suspense>
  );
}

async function ServicesResults({ searchParams }: { searchParams: ServicesSearchParams }) {
  const params = await searchParams;
  const search = Array.isArray(params.search) ? params.search[0] : params.search;

  return <ServiceBrowser initialSearch={search ?? ""} />;
}
