"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatCurrency } from "@/data/customerData";
import { useMyOrders } from "@/features/orders/hooks";
import { STATUS_LABEL, totalCount } from "@/features/orders/adapter";
import type { ApiOrderStatus, OrderSort } from "@/features/orders/api";
import { cn } from "@/lib/utils";
import { OrderPayChip, PayNowButton } from "../../_components/live/PaymentBits";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { ErrorBox, ListSkeleton, LiveStatusBadge, Pager, Thumb, shortDate, useDebounced } from "../../_components/live/OrderBits";

const TABS: ("ALL" | ApiOrderStatus)[] = ["ALL", "PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"];
const SORTS: { v: OrderSort; label: string }[] = [
  { v: "newest", label: "Newest first" }, { v: "oldest", label: "Oldest first" },
  { v: "scheduled_asc", label: "Scheduled: soonest" }, { v: "scheduled_desc", label: "Scheduled: latest" },
  { v: "total_desc", label: "Total: high to low" }, { v: "total_asc", label: "Total: low to high" },
];
const LIMIT = 10;

export default function MyOrdersLive() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("ALL");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<OrderSort>("newest");
  const [page, setPage] = useState(1);
  const search = useDebounced(q.trim());
  useEffect(() => setPage(1), [tab, search, sort]);

  const query = useMyOrders({ page, limit: LIMIT, sort, search: search || undefined, status: tab === "ALL" ? undefined : tab });
  const data = query.data;
  const counts = data?.meta.counts;
  const count = (t: (typeof TABS)[number]) => (!counts ? null : t === "ALL" ? totalCount(counts) : counts[t]);
  const list = data?.items ?? [];

  return (
    <AccountPage>
      <PageHeader title="My Orders" description="Track every service you've requested and completed." actions={<Button asChild><Link href="/services">New booking</Link></Button>} />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors", tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t === "ALL" ? "All" : STATUS_LABEL[t]}
              <span className={cn("rounded-full px-1.5 text-[10px]", tab === t ? "bg-primary-foreground/20" : "bg-muted")}>{count(t) ?? "–"}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, service, provider" className="pl-9" />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as OrderSort)}>
            <SelectTrigger className="h-10 w-full bg-background sm:w-48" aria-label="Sort orders">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.v} value={s.v}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {query.isLoading ? <ListSkeleton /> : query.isError ? (
        <ErrorBox message={query.error.message} onRetry={() => query.refetch()} retrying={query.isFetching} />
      ) : list.length === 0 ? (
        <EmptyState icon={ShoppingBag} title={search || tab !== "ALL" ? "No orders match" : "No orders yet"} description={search || tab !== "ALL" ? "Try another filter or search." : "Book your first service and it will show up here."} action={<Button asChild><Link href="/services">Explore services</Link></Button>} />
      ) : (
        <div className={cn("space-y-4 transition-opacity", query.isFetching && "opacity-60")}>
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>{["Order", "Service", "Provider", "Scheduled", "Total", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {list.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3 text-xs font-semibold">{o.number}</td>
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Thumb src={o.service.image} size={40} /><span className="line-clamp-1 max-w-[200px] font-medium">{o.service.title}</span></div></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{o.provider.name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{shortDate(o.date)}<br />{o.slot}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(o.total)}</td>
                    <td className="px-4 py-3"><div className="flex flex-col items-start gap-1"><LiveStatusBadge status={o.status} /><OrderPayChip order={o} />{o.pendingReschedule && <span className="text-[10px] font-medium text-amber-600">Reschedule pending</span>}</div></td>
                    <td className="px-4 py-3"><div className="flex justify-end gap-2">{USE_BACKEND_PAYMENTS && <PayNowButton order={o} />}<Button asChild size="sm" variant="outline"><Link href={`/account/my-orders/${o.id}`}>Details</Link></Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {list.map((o) => (
              <div key={o.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex gap-3">
                  <Thumb src={o.service.image} size={56} />
                  <div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-semibold">{o.service.title}</p><p className="text-[11px] text-muted-foreground">{o.number} · {o.provider.name}</p><p className="text-[11px] text-muted-foreground">{shortDate(o.date)} · {o.slot}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2"><LiveStatusBadge status={o.status} /><OrderPayChip order={o} />{o.pendingReschedule && <span className="text-[10px] font-medium text-amber-600">Reschedule pending</span>}<span className="ml-auto text-sm font-bold">{formatCurrency(o.total)}</span></div>
                {USE_BACKEND_PAYMENTS && <PayNowButton order={o} className="mt-3 w-full" />}
                <Button asChild size="sm" variant="outline" className="mt-2 w-full"><Link href={`/account/my-orders/${o.id}`}>View details</Link></Button>
              </div>
            ))}
          </div>
          <Pager page={data!.meta.page} totalPages={data!.meta.totalPages} onPage={setPage} disabled={query.isFetching} />
        </div>
      )}
    </AccountPage>
  );
}
