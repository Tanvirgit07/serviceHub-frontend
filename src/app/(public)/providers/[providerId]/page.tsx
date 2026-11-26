import React from "react";
import { notFound } from "next/navigation";
import { getProviderById } from "@/data/customerData";
import ProviderProfile from "../_components/ProviderProfile";

export function generateMetadata({ params }: { params: { providerId: string } }) {
  const p = getProviderById(params.providerId);
  return { title: `${p?.name ?? "Provider"} - ServiceHub`, description: p?.tagline };
}

export default function ProviderPage({ params }: { params: { providerId: string } }) {
  if (!getProviderById(params.providerId)) notFound();
  return <ProviderProfile providerId={params.providerId} />;
}
