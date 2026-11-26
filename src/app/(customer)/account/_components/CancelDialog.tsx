"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cancelStoredOrder, type OrderItem } from "@/data/ordersData";
import { cn } from "@/lib/utils";

const REASONS = ["Change of plans", "Found another provider", "Booked by mistake", "Schedule conflict", "Other"];

export function CancelDialog({ order, open, onOpenChange, onDone }: { order: OrderItem | null; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancel {order?.orderNumber}?</DialogTitle>
          <DialogDescription>Free cancellation up to 24 hours before the scheduled time. Later cancellations may incur a fee.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label>Reason</Label>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)}
                className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", reason === r ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>{r}</button>
            ))}
          </div>
          <Textarea placeholder="Anything else you'd like to share? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Keep booking</Button>
          <Button variant="destructive" disabled={!reason} onClick={() => {
            if (order && cancelStoredOrder(order.id)) { toast.success(`${order.orderNumber} cancelled`); onDone(); onOpenChange(false); setReason(""); setNote(""); }
          }}>Cancel order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
