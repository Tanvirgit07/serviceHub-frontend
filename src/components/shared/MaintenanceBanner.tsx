"use client";

import { Wrench } from "lucide-react";
import { usePlatform } from "@/features/platform/hooks";
import RichText from "@/components/shared/RichText";

/** Site-wide notice while the admin has maintenance mode on. Renders nothing otherwise (or when the API is unreachable). */
export default function MaintenanceBanner() {
  const { data } = usePlatform();
  if (!data?.maintenance.enabled) return null;
  return (
    <div role="status" aria-live="polite" className="w-full border-b border-amber-500/30 bg-amber-500/10 px-4 py-3 text-amber-900 dark:text-amber-200">
      <div className="mx-auto flex max-w-7xl items-start gap-3">
        <Wrench className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 text-sm">
          <p className="font-semibold">We are under maintenance</p>
          <RichText html={data.maintenance.message} className="mt-0.5 text-sm [&_a]:underline [&_p]:m-0" />
          <p className="mt-1 text-xs opacity-80">You can browse, but booking, payments and account changes are paused for now.</p>
        </div>
      </div>
    </div>
  );
}
