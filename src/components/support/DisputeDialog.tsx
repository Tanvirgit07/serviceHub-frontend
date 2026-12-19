"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSupportMutations } from "@/features/support/hooks";
import { DISPUTE_REASONS, type DisputeReason } from "@/features/support/api";
import { textToHtml } from "./helpers";

/** "Report a problem with this order". `disputeBase` = where the dispute page lives for this role. */
export default function DisputeDialog({ orderId, orderNumber, open, onOpenChange, disputeBase }: { orderId: string; orderNumber: string; open: boolean; onOpenChange: (o: boolean) => void; disputeBase: string }) {
  const router = useRouter();
  const { openDispute } = useSupportMutations();
  const [reason, setReason] = useState<DisputeReason>("POOR_QUALITY");
  const [text, setText] = useState("");

  const submit = () => {
    if (text.trim().length < 15) return toast.error("Please describe what went wrong (at least 15 characters)");
    openDispute.mutate({ orderId, reason, description: textToHtml(text) }, { onSuccess: (d) => { onOpenChange(false); setText(""); router.push(`${disputeBase}/${d.id}`); } });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !openDispute.isPending && onOpenChange(o)}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Report a problem with {orderNumber}</DialogTitle>
          <DialogDescription>Our team reviews every dispute. The other side is told and can add their version; you can add photos or documents afterwards.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>What happened?</Label>
            <Select value={reason} onValueChange={(v) => setReason(v as DisputeReason)}><SelectTrigger aria-label="Reason" className="h-10 rounded-md"><SelectValue /></SelectTrigger>
              <SelectContent>{DISPUTE_REASONS.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dsp-text">Tell us more</Label>
            <Textarea id="dsp-text" value={text} maxLength={5000} onChange={(e) => setText(e.target.value)} placeholder="Describe what went wrong, with dates, times and amounts." className="min-h-[130px] rounded-md" />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="h-9 rounded-md" disabled={openDispute.isPending} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="h-9 gap-1.5 rounded-md" disabled={openDispute.isPending} onClick={submit}>{openDispute.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Open dispute</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
