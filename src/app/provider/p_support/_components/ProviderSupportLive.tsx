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
  const list = useMemo(() => (orders.data?.items ?? []).map((o) => ({ id: o.id, number: o.number, label: o.service.title })), [orders.data]);
  return (
    <>
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="flex items-start justify-between gap-4 border-b border-border/60 bg-muted/30 px-6 py-5 sm:px-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Ticket className="h-5 w-5" /></span>
            <div><h2 className="text-lg font-bold tracking-tight text-foreground">My tickets</h2><p className="mt-0.5 text-sm text-muted-foreground">Track conversations with support.</p></div>
          </div>
          <Button size="sm" className="gap-1.5 rounded-xl" onClick={() => onOpenChange(true)}><Plus className="h-4 w-4" />New ticket</Button>
        </div>
        <div className="space-y-6 p-6 sm:p-8">
          <TicketListLive basePath="/provider/p_support" onNew={() => onOpenChange(true)} />
          <DisputesListLive basePath="/provider/p_support/disputes" />
        </div>
      </section>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[92vh] overflow-y-auto rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><LifeBuoy className="h-5 w-5" /></div>
            <DialogTitle className="text-lg font-bold">New support ticket</DialogTitle>
            <DialogDescription>Describe the issue and we will get back to you.</DialogDescription>
          </DialogHeader>
          <NewTicketForm categories={PROVIDER_CATEGORIES} orders={list} onCreated={(t) => { onOpenChange(false); router.push(`/provider/p_support/${t.number}`); }} onCancel={() => onOpenChange(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
