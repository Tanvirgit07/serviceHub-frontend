"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Clock,
  DollarSign,
  Loader2,
  Pencil,
  Send,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import RichText from "@/components/shared/RichText";
import { cn } from "@/lib/utils";
import { useProviderService, useSetAvailability, useSubmitForReview } from "@/features/services/hook/useProviderServices";
import {
  DeleteServiceDialog,
  LoadError,
  ServiceNotice,
  StatusBadge,
  VerifyBanner,
  fmtDate,
  fmtDuration,
  isReturnedDraft,
  money,
  useVerification,
} from "./shared";

export default function ServiceDetailsLive({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { data: s, isLoading, isError, error, refetch } = useProviderService(serviceId);
  const availability = useSetAvailability();
  const submit = useSubmitForReview();
  const verification = useVerification();
  const [showDelete, setShowDelete] = useState(false);
  const [active, setActive] = useState(0);

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <div className="h-5 w-28 animate-pulse rounded bg-muted" />
          <div className="h-8 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-80 animate-pulse rounded-md border border-border/80 bg-card" />
          <div className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
      </div>
    );
  }

  if (isError || !s) {
    return (
      <div className="p-6">
        <LoadError message={(error as Error)?.message || "We could not find this service."} onRetry={() => refetch()} />
      </div>
    );
  }

  const images = [...s.images].sort((a, b) => a.sortOrder - b.sortOrder);
  const shown = images[Math.min(active, Math.max(images.length - 1, 0))];
  const group = (t: "FEATURE" | "INCLUDED" | "EXCLUDED") => s.highlights.filter((h) => h.type === t);
  const returned = isReturnedDraft(s);
  const canSubmit = s.status === "DRAFT" && !returned;
  const unverified = verification.state === "unverified";

  const stats = [
    { icon: DollarSign, label: "Price", value: money(s.price) },
    { icon: Clock, label: "Duration", value: fmtDuration(s.duration) || "Not set" },
    {
      icon: Star,
      label: "Rating",
      value: s.ratingCount > 0 ? `${s.ratingAvg.toFixed(1)} (${s.ratingCount})` : "No reviews yet",
    },
    { icon: ShoppingBag, label: "Orders", value: String(s.ordersCount) },
  ];

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 h-8 gap-1.5 rounded-md text-xs text-muted-foreground">
              <Link href="/provider/p_services">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Services
              </Link>
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={s.status} />
              {s.category && (
                <span className="rounded bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {s.category.name}
                  {s.subCategory ? ` / ${s.subCategory.name}` : ""}
                </span>
              )}
              {s.isFeatured && (
                <span className="rounded bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                  Featured
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{s.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canSubmit && (
              <Button
                className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold"
                disabled={unverified || submit.isPending}
                onClick={() => submit.mutate(s.id)}
                title={unverified ? "Verify your business first" : undefined}
              >
                {submit.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Submit for review
              </Button>
            )}
            {s.status !== "SUSPENDED" && (
              <Button
                asChild
                variant={returned ? "default" : "outline"}
                className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold"
              >
                <Link href={`/provider/p_services/edit/${s.id}`}>
                  <Pencil className="h-3.5 w-3.5" />
                  {returned ? "Fix & resubmit" : "Edit"}
                </Link>
              </Button>
            )}
            <Button
              variant="outline"
              className="h-9 gap-1.5 rounded-md px-3.5 text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setShowDelete(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>

        <ServiceNotice
          service={s}
          action={
            <Button asChild size="sm" className="h-8 rounded-md px-3 text-xs font-semibold">
              <Link href={`/provider/p_services/edit/${s.id}`}>Fix &amp; resubmit</Link>
            </Button>
          }
        />
        {s.status === "DRAFT" && unverified && <VerifyBanner status={verification.status} />}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((x) => (
            <div key={x.label} className="flex items-center gap-3.5 rounded-md border border-border/80 bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <x.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold leading-none text-foreground tabular-nums sm:text-xl">
                  {x.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{x.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <section className="overflow-hidden rounded-md border border-border/80 bg-card">
              <div className="relative aspect-[16/8] bg-muted">
                {shown ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={shown.url} alt={s.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                    <Briefcase className="h-9 w-9" />
                    <span className="text-sm">No photos yet</span>
                    {s.status !== "SUSPENDED" && (
                      <Link href={`/provider/p_services/edit/${s.id}`} className="text-xs font-semibold text-primary hover:underline">
                        Add photos
                      </Link>
                    )}
                  </div>
                )}
              </div>
              {images.length > 1 && (
                <ul className="flex gap-2 overflow-x-auto p-3">
                  {images.map((im, i) => (
                    <li key={im.id}>
                      <button
                        type="button"
                        onClick={() => setActive(i)}
                        aria-label={`Show photo ${i + 1}`}
                        className={cn(
                          "h-16 w-24 overflow-hidden rounded-md border-2",
                          i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100",
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={im.url} alt="" className="h-full w-full object-cover" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3 rounded-md border border-border/80 bg-card p-5">
              <h2 className="text-base font-bold text-foreground sm:text-lg">About this service</h2>
              <RichText html={s.description} className="text-sm" />
            </section>

            {s.highlights.length > 0 && (
              <section className="grid gap-5 rounded-md border border-border/80 bg-card p-5 md:grid-cols-2">
                {(
                  [
                    ["INCLUDED", "Included", Check, "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"],
                    ["EXCLUDED", "Not included", X, "bg-muted text-muted-foreground"],
                  ] as const
                ).map(
                  ([t, label, Icon, cls]) =>
                    group(t).length > 0 && (
                      <div key={t} className="space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</h3>
                        <ul className="flex flex-wrap gap-2">
                          {group(t).map((h, i) => (
                            <li
                              key={i}
                              className={cn("inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium", cls)}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {h.text}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ),
                )}
                {group("FEATURE").length > 0 && (
                  <div className="space-y-2 md:col-span-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Key features &amp; guarantees
                    </h3>
                    <ul className="flex flex-wrap gap-2">
                      {group("FEATURE").map((h, i) => (
                        <li
                          key={i}
                          className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
                          {h.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <div className="space-y-4 rounded-md border border-border/80 bg-card p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">Open for bookings</p>
                  <p className="text-xs text-muted-foreground">
                    {s.availability ? "Customers can book this service." : "Paused. No new bookings."}
                  </p>
                </div>
                <Switch
                  checked={s.availability}
                  onCheckedChange={(v) => availability.mutate({ id: s.id, availability: v })}
                  aria-label="Open for bookings"
                />
              </div>
              <dl className="space-y-2 border-t border-border/60 pt-4 text-xs sm:text-sm">
                {(
                  [
                    ["Created", fmtDate(s.createAt)],
                    ["Last updated", fmtDate(s.updatedAt)],
                    ["Sent for review", fmtDate(s.submittedAt)],
                  ] as const
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-3">
                      <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        {k}
                      </dt>
                      <dd className="font-medium text-foreground">{v}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </aside>
        </div>
      </div>

      <DeleteServiceDialog
        service={showDelete ? s : null}
        onClose={() => setShowDelete(false)}
        onDeleted={() => router.push("/provider/p_services")}
      />
    </div>
  );
}
