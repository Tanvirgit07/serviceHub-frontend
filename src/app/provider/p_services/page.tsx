import React, { Suspense } from "react";
import PServicesList from "./_components/PServicesList";
import PServicesLive from "./_components/live/PServicesLive";
import { USE_BACKEND_SERVICES } from "@/lib/flags";

export const metadata = {
  title: "My Services - Provider Portal",
  description: "Manage your active services, pricing, and availability.",
};

export default function ProviderServicesPage() {
  return USE_BACKEND_SERVICES ? (
    <Suspense fallback={null}>
      <PServicesLive />
    </Suspense>
  ) : (
    <PServicesList />
  );
}
