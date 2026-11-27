"use client";

import React, { useEffect, useState } from "react";
import { Banknote, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MethodInput, MethodType, PayoutMethod } from "./api";
import { useMethodMutations, useRequestPayout } from "./hooks";
import { Notice, money } from "./shared";

const inputCls = "h-12 rounded-xl text-sm";
export const METHOD_NAME: Record<MethodType, string> = { BANK: "Bank account", BKASH: "bKash", NAGAD: "Nagad" };

/* ------------------------------ request payout ------------------------------ */
export function RequestPayoutDialog({ open, onOpenChange, available, methods }: {
  open: boolean; onOpenChange: (o: boolean) => void; available: number; methods: PayoutMethod[];
}) {
  const request = useRequestPayout();
  const [amount, setAmount] = useState("");
  const [methodId, setMethodId] = useState("");
  const [touched, setTouched] = useState(false);
  const [serverMsg, setServerMsg] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount(""); setTouched(false); setServerMsg("");
    setMethodId((methods.find((m) => m.isDefault) ?? methods[0])?.id ?? "");
  }, [open, methods]);

  const n = Number(amount);
  const err = !amount.trim() || !Number.isFinite(n) || n <= 0 ? "Enter the amount you want to withdraw."
    : !/^\d+(\.\d{1,2})?$/.test(amount.trim()) ? "Use at most 2 decimal places."
    : n > available ? `You can withdraw up to ${money(available)} right now.` : "";

  const submit = () => {
    setTouched(true); setServerMsg("");
    if (err || !methodId) return;
    request.mutate({ amount: n, methodId }, {
      onSuccess: () => onOpenChange(false),
      onError: (e) => { setServerMsg(e.message); toast.error(e.message || "Could not request the payout"); },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !request.isPending && onOpenChange(o)}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Request a payout</DialogTitle>
          <DialogDescription>Available to withdraw: <b className="text-foreground">{money(available)}</b></DialogDescription>
        </DialogHeader>
        {methods.length === 0 ? (
          <Notice tone="warning" title="Add a payout method first">Close this window and add a bank account, bKash or Nagad under “Payout methods”. Then you can request your payout.</Notice>
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="po-amount" className="text-sm font-semibold">Amount</Label>
              <div className="flex gap-2">
                <Input id="po-amount" inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" aria-invalid={touched && !!err} />
                <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => setAmount(available.toFixed(2))} disabled={available <= 0}>All</Button>
              </div>
              {touched && err && <p className="text-xs text-destructive">{err}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Send the money to</Label>
              <Select value={methodId} onValueChange={setMethodId}>
                <SelectTrigger aria-label="Payout method" className={inputCls}><SelectValue placeholder="Choose a method" /></SelectTrigger>
                <SelectContent>{methods.map((m) => <SelectItem key={m.id} value={m.id}>{m.label} ({m.masked})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {serverMsg && <Notice tone="warning" title="We could not send this request">{serverMsg}</Notice>}
            <p className="text-xs text-muted-foreground">Once requested, the amount is set aside for you. We review it, and you can follow its progress in the payout list.</p>
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => onOpenChange(false)} disabled={request.isPending}>Cancel</Button>
          {methods.length > 0 && (
            <Button className="h-11 gap-2 rounded-xl px-6" onClick={submit} disabled={request.isPending}>
              {request.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}Request payout
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ add / edit method ------------------------------ */
const BD_MOBILE = /^(?:\+?88)?01[3-9]\d{8}$/;

function validate(type: MethodType, f: Record<string, string>, editing: boolean) {
  const e: Record<string, string> = {};
  const label = f.label.trim();
  if (label.length < 2 || label.length > 60) e.label = "Give it a name of 2 to 60 characters, e.g. “My City Bank”.";
  const name = f.accountName.trim();
  if ((!editing || name) && (name.length < 2 || name.length > 80)) e.accountName = "Enter the account holder name (2 to 80 characters).";
  const num = f.accountNumber.replace(/[\s-]/g, "");
  if (!editing || num) {
    if (type === "BANK") { if (!/^[A-Za-z0-9]{6,34}$/.test(num)) e.accountNumber = "Account numbers use 6 to 34 letters or digits only."; }
    else if (!BD_MOBILE.test(num)) e.accountNumber = "Enter a Bangladesh mobile number, e.g. 01712345678.";
  }
  if (type === "BANK" && !editing && !f.bankName.trim()) e.bankName = "Enter your bank name.";
  return e;
}

export function MethodFormDialog({ open, onOpenChange, method, isFirst }: {
  open: boolean; onOpenChange: (o: boolean) => void; method: PayoutMethod | null; isFirst: boolean;
}) {
  const { create, update } = useMethodMutations();
  const editing = !!method;
  const [type, setType] = useState<MethodType>("BANK");
  const [f, setF] = useState({ label: "", accountName: "", accountNumber: "", bankName: "", branch: "" });
  const [touched, setTouched] = useState(false);
  const busy = create.isPending || update.isPending;

  useEffect(() => {
    if (!open) return;
    setType(method?.type ?? "BANK");
    setF({ label: method?.label ?? "", accountName: "", accountNumber: "", bankName: "", branch: "" });
    setTouched(false);
  }, [open, method]);

  const errors = validate(type, f, editing);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = () => {
    setTouched(true);
    if (Object.keys(errors).length) return;
    const num = f.accountNumber.replace(/[\s-]/g, "");
    const done = { onSuccess: () => onOpenChange(false) };
    if (!method) {
      const data: MethodInput = { type, label: f.label.trim(), accountName: f.accountName.trim(), accountNumber: num, ...(isFirst ? { isDefault: true } : {}) };
      if (type === "BANK") { data.bankName = f.bankName.trim(); if (f.branch.trim()) data.branch = f.branch.trim(); }
      create.mutate(data, done);
      return;
    }
    const data: MethodInput = {};
    if (f.label.trim() !== method.label) data.label = f.label.trim();
    if (f.accountName.trim()) data.accountName = f.accountName.trim();
    if (num) data.accountNumber = num;
    if (type === "BANK") { if (f.bankName.trim()) data.bankName = f.bankName.trim(); if (f.branch.trim()) data.branch = f.branch.trim(); }
    if (!Object.keys(data).length) { toast.info("Nothing to change"); return; }
    update.mutate({ id: method.id, data }, done);
  };

  const field = (id: keyof typeof f, label: string, props: React.ComponentProps<typeof Input> = {}, hint?: string) => (
    <div className="space-y-2">
      <Label htmlFor={`pm-${id}`} className="text-sm font-semibold">{label}</Label>
      <Input id={`pm-${id}`} className={inputCls} value={f[id]} onChange={set(id)} aria-invalid={touched && !!errors[id]} {...props} />
      {touched && errors[id] ? <p className="text-xs text-destructive">{errors[id]}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{editing ? "Edit payout method" : "Add payout method"}</DialogTitle>
          <DialogDescription>{editing ? "Change only what you need. Fields left blank stay as they are." : "Where should we send your money?"}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as MethodType)} disabled={editing}>
              <SelectTrigger aria-label="Method type" className={inputCls}><SelectValue /></SelectTrigger>
              <SelectContent>{(Object.keys(METHOD_NAME) as MethodType[]).map((t) => <SelectItem key={t} value={t}>{METHOD_NAME[t]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {field("label", "Display name", { placeholder: type === "BANK" ? "e.g. City Bank – Savings" : "e.g. My bKash", maxLength: 60 }, "Only you see this name. It helps you pick the right method.")}
          {type === "BANK" && field("bankName", "Bank name", { placeholder: "e.g. City Bank", maxLength: 80 })}
          {type === "BANK" && field("branch", "Branch (optional)", { placeholder: "e.g. Gulshan", maxLength: 80 })}
          {field("accountName", "Account holder name", { placeholder: "Name on the account", maxLength: 80, autoComplete: "off" }, editing ? "Leave blank to keep the current name." : undefined)}
          {field("accountNumber", type === "BANK" ? "Account number" : "Mobile number", {
            type: "text", inputMode: type === "BANK" ? "text" : "tel", autoComplete: "off", maxLength: 40, placeholder: editing ? "Leave blank to keep the current number" : type === "BANK" ? "Account number" : "01712345678",
          }, editing ? `Current: ${method?.masked}. For your safety we never show the full number. Leave blank to keep it.` : "For your safety, we only ever show the last 4 digits after saving.")}
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button className="h-11 gap-2 rounded-xl px-6" onClick={submit} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{editing ? "Save changes" : "Save method"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteMethodDialog({ method, onClose }: { method: PayoutMethod | null; onClose: () => void }) {
  const { remove } = useMethodMutations();
  return (
    <Dialog open={!!method} onOpenChange={(o) => !o && !remove.isPending && onClose()}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Remove this payout method?</DialogTitle>
          <DialogDescription>{method?.label} ({method?.masked}) will be removed. This cannot be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="h-11 rounded-xl" onClick={onClose} disabled={remove.isPending}>Keep it</Button>
          <Button variant="destructive" className="h-11 gap-2 rounded-xl px-6" disabled={remove.isPending}
            onClick={() => method && remove.mutate(method.id, { onSuccess: onClose })}>
            {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Remove
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
