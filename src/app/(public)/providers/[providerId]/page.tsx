import React from "react";
import { notFound } from "next/navigation";
import { getProviderById } from "@/data/customerData";
import { USE_LIVE_PROVIDER_PAGE } from "@/features/public-provider/flag";
import ProviderProfile from "../_components/ProviderProfile";
import ProviderProfileLive from "../_components/ProviderProfileLive";

export function generateMetadata({ params }: { params: { providerId: string } }) {
  // Live ids are UUIDs fetched in the browser, so the title stays generic there.
  if (USE_LIVE_PROVIDER_PAGE) return { title: "Provider - ServiceHub" };
  const p = getProviderById(params.providerId);
  return { title: `${p?.name ?? "Provider"} - ServiceHub`, description: p?.tagline };
}

export default function ProviderPage({ params }: { params: { providerId: string } }) {
  if (USE_LIVE_PROVIDER_PAGE) return <ProviderProfileLive providerId={params.providerId} />;
  if (!getProviderById(params.providerId)) notFound();
  return <ProviderProfile providerId={params.providerId} />;
}
