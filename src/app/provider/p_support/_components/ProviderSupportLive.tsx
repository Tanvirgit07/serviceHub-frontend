"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import TicketListLive from "@/components/support/TicketListLive";
import DisputesListLive from "@/components/support/DisputesListLive";
import NewTicketForm, { PROVIDER_CATEGORIES } from "@/components/support/NewTicketForm";
import { useProviderOrders } from "@/features/provider-orders/hooks";

/** The live "My tickets" + "My disputes" cards of the provider Help & Support page, plus the new-ticket dialog. */
export function ProviderTicketsLive({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const orders = useProviderOrders({ limit: 50 }, open);
  const list = useMemo(
    () => (orders.data?.items ?? []).map((o) => ({ id: o.id, number: o.number, label: o.service.title })),
    [orders.data],
  );
  return (
    <>
      <section className="overflow-hidden rounded-md border border-border/80 bg-card">
        <div className="flex items-start justify-between gap-4 border-b border-border/70 bg-muted/20 px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
              <Ticket className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">My tickets</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Track conversations with support.</p>
            </div>
          </div>
          <Button size="sm" className="h-8 gap-1.5 rounded-md px-3 text-xs font-semibold" onClick={() => onOpenChange(true)}>
            <Plus className="h-3.5 w-3.5" />
            New ticket
          </Button>
        </div>
        <div className="space-y-6 p-5">
          <TicketListLive basePath="/provider/p_support" onNew={() => onOpenChange(true)} />
          <DisputesListLive basePath="/provider/p_support/disputes" />
        </div>
      </section>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-md sm:max-w-lg">
          <DialogHeader className="border-b border-border/60 pb-3.5">
            <DialogTitle className="text-lg font-bold">New support ticket</DialogTitle>
            <DialogDescription>Describe the issue and we will get back to you.</DialogDescription>
          </DialogHeader>
          <NewTicketForm
            categories={PROVIDER_CATEGORIES}
            orders={list}
            onCreated={(t) => {
              onOpenChange(false);
              router.push(`/provider/p_support/${t.number}`);
            }}
            onCancel={() => onOpenChange(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
