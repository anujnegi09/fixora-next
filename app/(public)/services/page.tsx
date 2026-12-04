import type { Metadata } from "next";

import { ServiceBrowser } from "@/components/services/service-browser";

export const metadata: Metadata = {
  title: "Services in Dehradun | Fixora",
  description: "Browse trusted local services in Dehradun.",
};

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string | string[] }>;
}) {
  const params = await searchParams;
  const search = Array.isArray(params.search) ? params.search[0] : params.search;

  return <ServiceBrowser initialSearch={search ?? ""} />;
}
