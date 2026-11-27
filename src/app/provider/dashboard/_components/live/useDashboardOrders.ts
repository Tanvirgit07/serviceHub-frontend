"use client";

import { USE_BACKEND_ORDERS } from "@/lib/flags";
import { useProviderOrders } from "@/features/provider-orders/hooks";

const OPEN = "PENDING,CONFIRMED,IN_PROGRESS";
const todayYmd = () => new Intl.DateTimeFormat("en-CA").format(new Date());

/** Small order queries for the dashboard (counts, today's jobs, next jobs). Disabled — and never fetched — when the flag is off. */
export function useDashboardOrders() {
  const on = USE_BACKEND_ORDERS;
  const today = todayYmd();
  const counts = useProviderOrders({ limit: 1 }, on);
  const todays = useProviderOrders({ limit: 1, status: OPEN, from: today, to: today }, on);
  const upcoming = useProviderOrders({ limit: 5, status: OPEN, from: today, sort: "scheduled_asc" }, on);
  return {
    on,
    loading: counts.isLoading || upcoming.isLoading,
    error: counts.isError || upcoming.isError,
    retry: () => { counts.refetch(); todays.refetch(); upcoming.refetch(); },
    counts: counts.data?.meta.counts,
    total: counts.data ? Object.values(counts.data.meta.counts).reduce((a, b) => a + b, 0) : 0,
    todayCount: todays.data?.meta.total ?? 0,
    upcoming: upcoming.data?.items ?? [],
  };
}
