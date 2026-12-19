"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BookingCalendar } from "@/components/customer/BookingCalendar";
import { SlotPicker } from "@/components/customer/SlotPicker";
import { useRescheduleOrder } from "@/features/orders/hooks";
import { statusOf, type ApiOrder, type ApiSlot } from "@/features/orders/api";
import { isoDay } from "@/features/orders/adapter";

/** Request a new date/slot. The provider must approve — the order keeps its current time until then. */
export function RescheduleDialogLive({ order, open, onOpenChange, onDone, onForbidden }: {
  order: ApiOrder | null; open: boolean; onOpenChange: (o: boolean) => void; onDone?: () => void; onForbidden?: () => void;
}) {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState<ApiSlot | null>(null);
  const [note, setNote] = useState("");
  const m = useRescheduleOrder();

  useEffect(() => { if (open) { setDate(""); setSlot(null); setNote(""); } }, [open, order?.id]);

  const { min, max } = useMemo(() => { const b = new Date(); b.setDate(b.getDate() + 120); return { min: isoDay(new Date()), max: isoDay(b) }; }, []);

  const submit = () => {
    if (!order || !slot || m.isPending) return;
    m.mutate({ id: order.id, scheduledAt: slot.start, note: note.trim() || undefined }, {
      onSuccess: () => { toast.success("Reschedule request sent — waiting for provider approval"); onOpenChange(false); onDone?.(); },
      onError: (e) => {
        const code = statusOf(e);
        if (code === 403) { toast.error("Rescheduling is not available right now. Please cancel and book again if you need a new time."); onOpenChange(false); onForbidden?.(); }
        else if (code === 409) { toast.error(e.message || "That slot is not available or a request is already pending."); setSlot(null); qc.invalidateQueries({ queryKey: ["orders-live", "slots"] }); }
        else toast.error(e.message || "Could not send the reschedule request");
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !m.isPending && onOpenChange(v)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Reschedule {order?.number}</DialogTitle>
          <DialogDescription>Pick a new date and time. Your provider must approve the change — until then your current time stays.</DialogDescription>
        </DialogHeader>
        {order && (
          <div className="space-y-4">
            <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">Current time: <span className="font-semibold text-foreground">{order.date} · {order.slot}</span></p>
            <div className="rounded-xl border border-border bg-muted/30 p-4"><BookingCalendar value={date} onChange={(d) => { setDate(d); setSlot(null); }} min={min} max={max} /></div>
            <div><Label className="mb-2 block text-sm">Available times</Label><SlotPicker serviceId={order.service.id} date={date} value={slot?.start ?? ""} onChange={setSlot} /></div>
            <div><Label htmlFor="rs-note" className="text-sm">Note to provider <span className="font-normal text-muted-foreground">(optional)</span></Label><Textarea id="rs-note" maxLength={500} className="mt-1.5" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={m.isPending}>Close</Button>
          <Button disabled={!slot || m.isPending} onClick={submit}>{m.isPending ? "Sending…" : "Request new time"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
