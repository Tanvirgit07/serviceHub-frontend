"use client";

import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { useProviderEarnings } from "@/features/provider-payments/hooks";
import { monthLabel } from "@/features/provider-payments/shared";

/** Dashboard money widgets from GET /provider/earnings. Disabled — and never fetched — when the flag is off. */
export function useDashboardMoney() {
  const on = USE_BACKEND_PAYMENTS;
  const q = useProviderEarnings(on);
  const monthly = q.data?.monthly ?? [];
  const cur = monthly[monthly.length - 1];
  const prev = monthly[monthly.length - 2];
  return {
    on,
    loading: q.isLoading,
    error: q.isError,
    retry: () => { q.refetch(); },
    available: q.data?.balance.available ?? 0,
    thisMonth: cur?.earned ?? 0,
    deltaPct: prev && prev.earned > 0 ? Math.round(((cur.earned - prev.earned) / prev.earned) * 100) : null,
    chart: monthly.slice(-6).map((m) => ({ label: monthLabel(m.month), earned: m.earned })),
  };
}
