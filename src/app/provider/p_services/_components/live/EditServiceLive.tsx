"use client";

import React from "react";
import { useProviderService } from "@/features/services/hook/useProviderServices";
import ServiceFormLive from "./ServiceFormLive";
import { LoadError } from "./shared";

function EditServiceSkeleton() {
  return (
    <div className="p-6">
      <div className="w-full space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-44 animate-pulse rounded bg-muted" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="h-4 w-64 animate-pulse rounded bg-muted/60" />
          </div>
          <div className="w-full rounded-lg border border-border/80 bg-card p-4 sm:w-72 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
              <div className="h-3.5 w-10 animate-pulse rounded bg-muted" />
            </div>
            <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
          </div>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-6">
            <div className="rounded-lg border border-border/80 bg-card p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="h-5 w-40 animate-pulse rounded bg-muted" />
                <div className="h-3.5 w-56 animate-pulse rounded bg-muted/60" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
                <div className="h-32 w-full animate-pulse rounded-lg bg-muted/50" />
              </div>
            </div>

            <div className="rounded-lg border border-border/80 bg-card p-6 space-y-5">
              <div className="space-y-1.5">
                <div className="h-5 w-36 animate-pulse rounded bg-muted" />
                <div className="h-3.5 w-52 animate-pulse rounded bg-muted/60" />
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
                <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border/80 bg-card p-5 space-y-4">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="h-44 w-full animate-pulse rounded-lg bg-muted/60" />
            <div className="space-y-2">
              <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-muted/60" />
            </div>
            <div className="flex gap-2 pt-2">
              <div className="h-10 flex-1 animate-pulse rounded-lg bg-muted/60" />
              <div className="h-10 flex-1 animate-pulse rounded-lg bg-muted" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EditServiceLive({ serviceId }: { serviceId: string }) {
  const { data, isLoading, isError, error, refetch } = useProviderService(serviceId);

  if (isLoading) return <EditServiceSkeleton />;
  if (isError || !data) {
    return <div className="p-6"><LoadError message={(error as Error)?.message || "We could not find this service."} onRetry={() => refetch()} /></div>;
  }
  // `key` only changes with the service itself, so background refetches never wipe what the user is typing.
  return <ServiceFormLive key={data.id} service={data} />;
}
