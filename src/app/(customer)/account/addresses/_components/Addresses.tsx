"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Briefcase, Home, Info, MapPin, Pencil, Phone, Plus, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { cn } from "@/lib/utils";
import { USE_BACKEND_ACCOUNT } from "@/lib/flags";
import { useAddressMutations, useAddresses, useMe } from "@/features/account/hooks";
import type { ApiAddress } from "@/features/account/api";
import { CURRENT_CUSTOMER, INITIAL_ADDRESSES, getStoredAddresses, saveStoredAddresses, type Address } from "@/data/customerData";

const ICONS = { Home, Office: Briefcase, Other: MapPin } as const;

/** Backend address → the card shape used by this page (recipient/phone come from the signed-in profile). */
const toUi = (a: ApiAddress, name: string, phone: string): Address => ({
  id: a.id,
  label: a.label === "Home" || a.label === "Office" ? a.label : "Other",
  recipient: name,
  phone,
  line: a.area ? `${a.line1}, ${a.area}` : a.line1,
  city: a.city,
  isDefault: a.isDefault,
});

const blank = (): Address => ({
  id: "", label: "Home", recipient: CURRENT_CUSTOMER.name, phone: CURRENT_CUSTOMER.phone, line: "", city: "Dhaka", isDefault: false,
});

export default function Addresses() {
  const [localList, setList] = useState<Address[]>(INITIAL_ADDRESSES);
  const [form, setForm] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState<Address | null>(null);

  // Real backend (NEXT_PUBLIC_USE_BACKEND_ACCOUNT=true)
  const remote = useAddresses();
  const me = useMe();
  const mut = useAddressMutations();
  const list: Address[] = USE_BACKEND_ACCOUNT
    ? (remote.data ?? []).map((a) => toUi(a, me.data?.name ?? "", me.data?.phone ?? ""))
    : localList;
  const busy = USE_BACKEND_ACCOUNT && (mut.create.isPending || mut.update.isPending || mut.remove.isPending || mut.makeDefault.isPending);

  useEffect(() => { if (!USE_BACKEND_ACCOUNT) setList(getStoredAddresses()); }, []);

  const persist = (next: Address[]) => {
    // always exactly one default
    if (next.length && !next.some((a) => a.isDefault)) next = next.map((a, i) => ({ ...a, isDefault: i === 0 }));
    setList(next);
    saveStoredAddresses(next);
  };

  const save = () => {
    if (!form) return;
    if (USE_BACKEND_ACCOUNT) {
      if (!form.line.trim() || !form.city.trim()) return toast.error("Address and city are required.");
      const payload = { label: form.label, line1: form.line.trim(), city: form.city.trim(), isDefault: form.isDefault };
      const done = { onSuccess: () => setForm(null) };
      if (form.id) mut.update.mutate({ id: form.id, data: payload }, done);
      else mut.create.mutate(payload, done);
      return;
    }
    if (!form.recipient.trim() || !form.line.trim() || !form.city.trim()) return toast.error("Recipient, address and city are required.");
    if (!/^[+\d][\d\s-]{6,}$/.test(form.phone.trim())) return toast.error("Enter a valid phone number.");
    const isNew = !form.id;
    const item: Address = { ...form, id: form.id || `addr-${Date.now()}`, isDefault: form.isDefault || list.length === 0 };
    let next = isNew ? [...list, item] : list.map((a) => (a.id === item.id ? item : a));
    if (item.isDefault) next = next.map((a) => ({ ...a, isDefault: a.id === item.id }));
    persist(next);
    setForm(null);
    toast.success(isNew ? "Address added" : "Address updated");
  };

  const setDefault = (id: string) => {
    if (USE_BACKEND_ACCOUNT) return mut.makeDefault.mutate(id);
    persist(list.map((a) => ({ ...a, isDefault: a.id === id })));
    toast.success("Default address updated");
  };

  const upd = (patch: Partial<Address>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <AccountPage>
      <PageHeader
        title="My Addresses"
        description="Save the places where you'd like services delivered."
        actions={
          <Button
            onClick={() => setForm(blank())}
            className="h-10 gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <Plus className="h-4 w-4" />
            Add address
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-muted/35 p-3.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>Select these while booking — your default address is pre-filled in the booking form.</span>
      </div>

      {USE_BACKEND_ACCOUNT && remote.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-44 animate-pulse rounded-xl bg-muted" />)}</div>
      ) : USE_BACKEND_ACCOUNT && remote.isError ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <p className="font-semibold">We couldn&apos;t load your addresses</p>
          <p className="mt-1 text-sm text-muted-foreground">{(remote.error as Error)?.message}</p>
          <Button variant="outline" className="mt-4" onClick={() => remote.refetch()}>Try again</Button>
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" description="Add your home or office to book faster." action={<Button onClick={() => setForm(blank())}>Add address</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => {
            const Icon = ICONS[a.label] ?? MapPin;
            return (
              <div
                key={a.id}
                className={cn(
                  "flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-border",
                  a.isDefault ? "border-emerald-500/40 bg-emerald-500/[0.02]" : "border-border/80",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                        a.isDefault ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-foreground",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">{a.label}</p>
                      <p className="text-[11px] text-muted-foreground">{a.city}</p>
                    </div>
                  </div>
                  {a.isDefault && <Badge variant="success" className="rounded-md px-2 py-0.5 text-[11px]">Default</Badge>}
                </div>
                <div className="mt-4 flex-1 space-y-1.5 text-xs text-muted-foreground">
                  {a.recipient && (
                    <p className="flex items-center gap-2 text-foreground/90">
                      <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate font-medium">{a.recipient}</span>
                    </p>
                  )}
                  {a.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span>{a.phone}</span>
                    </p>
                  )}
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{a.line}, {a.city}</span>
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 border-t border-border/60 pt-3">
                  {!a.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 rounded-lg px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                      onClick={() => setDefault(a.id)}
                    >
                      Set as default
                    </Button>
                  )}
                  <div className="ml-auto flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground" onClick={() => setForm(a)} aria-label="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting(a)} aria-label="Delete">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Edit address" : "Add new address"}</DialogTitle>
            <DialogDescription>Providers use this to reach your location.</DialogDescription>
          </DialogHeader>
          {form && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Label</Label>
                <Select value={form.label} onValueChange={(v) => upd({ label: v as Address["label"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Home">Home</SelectItem>
                    <SelectItem value="Office">Office</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {!USE_BACKEND_ACCOUNT && <div className="space-y-1.5"><Label>Recipient</Label><Input value={form.recipient} onChange={(e) => upd({ recipient: e.target.value })} /></div>}
              {!USE_BACKEND_ACCOUNT && <div className="space-y-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => upd({ phone: e.target.value })} /></div>}
              <div className="space-y-1.5"><Label>City</Label><Input value={form.city} onChange={(e) => upd({ city: e.target.value })} /></div>
              <div className="space-y-1.5 sm:col-span-2"><Label>Address</Label><Input value={form.line} onChange={(e) => upd({ line: e.target.value })} placeholder="House, road, area" /></div>
              <label className="flex items-center gap-2 text-xs sm:col-span-2">
                <input type="checkbox" checked={form.isDefault} onChange={(e) => upd({ isDefault: e.target.checked })} className="h-4 w-4 rounded border-input accent-primary" />
                Set as my default address
              </label>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button onClick={save} disabled={busy}>{busy ? "Saving…" : "Save address"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Delete address?</DialogTitle>
            <DialogDescription>{deleting?.label} — {deleting?.line} will be removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => {
              if (USE_BACKEND_ACCOUNT) { mut.remove.mutate(deleting!.id, { onSuccess: () => setDeleting(null) }); return; }
              persist(list.filter((a) => a.id !== deleting!.id)); setDeleting(null); toast.success("Address deleted");
            }}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AccountPage>
  );
}
