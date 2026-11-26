"use client";

import React from "react";
import Image from "next/image";
import { Clock } from "lucide-react";
import type { Service } from "@/data/servicesData";
import { type Address, type BookingDraft, formatCurrency } from "@/data/customerData";

export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function resolveAddress(draft: BookingDraft, addresses: Address[]): string {
  if (draft.addressId === "new") return draft.customAddress.trim();
  const a = addresses.find((x) => x.id === draft.addressId);
  return a ? `${a.line}, ${a.city}` : "";
}

export function ServiceMini({ service }: { service: Service }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className="relative aspect-[16/9] bg-muted">
        <Image src={service.imageUrl} alt={service.title} fill sizes="380px" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800">{service.category}</span>
      </div>
      <div className="p-3.5">
        <p className="line-clamp-2 text-sm font-bold leading-snug">{service.title}</p>
        <p className="mt-1 truncate text-xs text-muted-foreground">by {service.provider.name}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" /> {service.duration}
        </p>
      </div>
    </div>
  );
}

export function PriceRows({
  base,
  platformFee,
  discount,
  total,
}: {
  base: number;
  platformFee: number;
  discount: number;
  total: number;
}) {
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between"><span className="text-muted-foreground">Service price</span><span className="tabular-nums">{formatCurrency(base)}</span></div>
      <div className="flex justify-between"><span className="text-muted-foreground">Platform fee</span><span className="tabular-nums">{formatCurrency(platformFee)}</span></div>
      {discount > 0 && (
        <div className="flex justify-between text-emerald-600"><span>Discount</span><span>-{formatCurrency(discount)}</span></div>
      )}
      <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
        <span>Total</span><span className="text-xl tabular-nums">{formatCurrency(total)}</span>
      </div>
    </div>
  );
}

export function SummaryCard({ children, title = "Order summary" }: { children: React.ReactNode; title?: string }) {
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-lg shadow-black/5">
        <h2 className="flex items-center gap-2 text-sm font-bold">
          <span className="h-4 w-1 rounded-full bg-primary" />
          {title}
        </h2>
        {children}
      </div>
    </aside>
  );
}

export function Card({
  title,
  children,
  action,
  icon: Icon,
  description,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ElementType;
  description?: string;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Icon className="h-[18px] w-[18px]" />
            </span>
          )}
          <div>
            <h2 className="text-base font-bold leading-tight">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-[11px] font-medium text-rose-600">{msg}</p> : null;
}

export function MissingService() {
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
      <h1 className="text-xl font-bold">Service not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">This service may have been removed or the link is incorrect.</p>
      <a href="/services" className="mt-6 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Browse services</a>
    </div>
  );
}
