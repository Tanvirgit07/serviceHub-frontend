"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCancelOrder } from "@/features/orders/hooks";
import { statusOf, type ApiOrder } from "@/features/orders/api";
import { cn } from "@/lib/utils";

const REASONS = ["Change of plans", "Found another provider", "Booked by mistake", "Schedule conflict", "Other"];

export function CancelDialogLive({ order, open, onOpenChange, onDone }: { order: ApiOrder | null; open: boolean; onOpenChange: (o: boolean) => void; onDone?: () => void }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const cancel = useCancelOrder();

  const submit = () => {
    if (!order || cancel.isPending) return;
    const text = [reason, note.trim()].filter(Boolean).join(" — ").slice(0, 500);
    cancel.mutate({ id: order.id, reason: text }, {
      onSuccess: (o) => {
        if (o.lateCancellation) toast.warning(`${o.number} cancelled — marked as a late cancellation.`);
        else toast.success(`${o.number} cancelled`);
        setReason(""); setNote(""); onOpenChange(false); onDone?.();
      },
      onError: (e) => toast.error(statusOf(e) === 409 ? "This order can no longer be cancelled (its status has changed)." : e.message || "Could not cancel the order"),
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !cancel.isPending && onOpenChange(v)}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancel {order?.number}?</DialogTitle>
          <DialogDescription>You can cancel while the order is pending or confirmed.</DialogDescription>
        </DialogHeader>
        {order?.status === "CONFIRMED" && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>The provider has already confirmed this booking. If you cancel inside the free-cancellation window, it is recorded as a <b>late cancellation</b>.</span>
          </div>
        )}
        <div className="space-y-3">
          <Label>Reason</Label>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", reason === r ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>{r}</button>
            ))}
          </div>
          <Textarea maxLength={400} placeholder="Anything else you'd like to share? (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={cancel.isPending}>Keep booking</Button>
          <Button variant="destructive" disabled={!reason || cancel.isPending} onClick={submit}>{cancel.isPending ? "Cancelling…" : "Cancel order"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
