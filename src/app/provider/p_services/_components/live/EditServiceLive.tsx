"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { useProviderService } from "@/features/services/hook/useProviderServices";
import ServiceFormLive from "./ServiceFormLive";
import { LoadError } from "./shared";

export default function EditServiceLive({ serviceId }: { serviceId: string }) {
  const { data, isLoading, isError, error, refetch } = useProviderService(serviceId);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading your service...</p>
      </div>
    );
  }
  if (isError || !data) {
    return <div className="p-6"><LoadError message={(error as Error)?.message || "We could not find this service."} onRetry={() => refetch()} /></div>;
  }
  // `key` only changes with the service itself, so background refetches never wipe what the user is typing.
  return <ServiceFormLive key={data.id} service={data} />;
}
