"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MIN_PAYOUT, type PayoutMethod } from "@/data/provider/financeData";
import { formatCurrency } from "@/data/customerData";

export function WithdrawDialog({ open, onOpenChange, available, methods, onRequest }: {
  open: boolean; onOpenChange: (o: boolean) => void; available: number; methods: PayoutMethod[];
  onRequest: (amount: number, methodId: string) => string | null;
}) {
  const [amount, setAmount] = useState("");
  const [methodId, setMethodId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount("");
      setError(null);
      setMethodId((methods.find((m) => m.isDefault) ?? methods[0])?.id ?? "");
    }
  }, [open, methods]);

  const submit = () => {
    const err = onRequest(Number(amount), methodId);
    if (err) { setError(err); return; }
    toast.success(`Payout of ${formatCurrency(Number(amount))} requested`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Withdraw earnings</DialogTitle>
          <DialogDescription>Available balance: <b className="text-foreground">{formatCurrency(available)}</b> · minimum {formatCurrency(MIN_PAYOUT)}</DialogDescription>
        </DialogHeader>

        {methods.length === 0 ? (
          <p className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">Add a payout method in Payouts before requesting a withdrawal.</p>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="wd-amount">Amount (USD)</Label>
              <div className="flex gap-2">
                <Input id="wd-amount" type="number" min={0} step="0.01" value={amount} onChange={(e) => { setAmount(e.target.value); setError(null); }} placeholder="0.00" />
                <Button type="button" variant="outline" onClick={() => setAmount(String(available))}>Max</Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Send to</Label>
              <div className="space-y-2">
                {methods.map((m) => (
                  <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors ${methodId === m.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
                    <input type="radio" name="wd-method" className="mt-1 accent-primary" checked={methodId === m.id} onChange={() => setMethodId(m.id)} />
                    <span><span className="block font-semibold">{m.label}</span><span className="text-xs text-muted-foreground">{m.detail}</span></span>
                  </label>
                ))}
              </div>
            </div>
            {error && <p className="text-xs font-medium text-destructive">{error}</p>}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={methods.length === 0}>Request payout</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
