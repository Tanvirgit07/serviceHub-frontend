"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TIME_SLOTS } from "@/data/customerData";
import type { OrderItem } from "@/data/ordersData";
import { rescheduleOrder } from "./orderHelpers";
import { cn } from "@/lib/utils";

export function RescheduleDialog({ order, open, onOpenChange, onDone }: { order: OrderItem | null; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  useEffect(() => {
    if (order) { setDate(order.scheduledDate); setSlot(order.scheduledTimeSlot); }
  }, [order, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule booking</DialogTitle>
          <DialogDescription>Pick a new date and time. The provider will be notified to approve the change.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>New date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Time slot</Label>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((t) => (
                <button key={t} type="button" onClick={() => setSlot(t)}
                  className={cn("rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors", slot === t ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!date || !slot} onClick={() => {
            if (order && rescheduleOrder(order.id, date, slot)) { toast.success("Reschedule request sent"); onDone(); onOpenChange(false); }
          }}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
