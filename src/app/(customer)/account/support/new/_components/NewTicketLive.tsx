"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import NewTicketForm, { CUSTOMER_CATEGORIES } from "@/components/support/NewTicketForm";
import { useMyOrders } from "@/features/orders/hooks";

export default function NewTicketLive() {
  const router = useRouter();
  const params = useSearchParams();
  const orders = useMyOrders({ limit: 50, sort: "newest" });
  const list = useMemo(() => (orders.data?.items ?? []).map((o) => ({ id: o.id, number: o.number, label: o.service.title })), [orders.data]);
  // existing links pass the order NUMBER (?order=ORD-10482); the API wants the id
  const wanted = params.get("order");
  const initial = list.find((o) => o.number === wanted || o.id === wanted)?.id;

  return (
    <AccountPage>
      <Link
        href="/account/support"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Help &amp; Support
      </Link>

      <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center py-4">
        <div className="w-full max-w-2xl space-y-5">
          <PageHeader
            title="New support ticket"
            description="Tell us what's wrong and our support team will get back to you."
          />

          <div className="rounded-lg border border-border/80 bg-card p-6 sm:p-7">
            <div className="mb-5 border-b border-border/60 pb-4">
              <h2 className="text-sm font-bold text-foreground">Ticket details</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Select a category and link an order if your issue is about a specific booking.
              </p>
            </div>
            {/* key: re-mount once the orders are known so the preselected order is applied */}
            <NewTicketForm
              key={initial ?? "none"}
              categories={CUSTOMER_CATEGORIES}
              orders={list}
              initialOrderId={initial}
              onCreated={(t) => router.push(`/account/support/${t.number}`)}
              onCancel={() => router.push("/account/support")}
            />
          </div>
        </div>
      </div>
    </AccountPage>
  );
}
