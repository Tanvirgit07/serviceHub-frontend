"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowRight, FolderPlus, Layers, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { Field, SectionCard } from "@/components/provider/FormBits";
import { useStored } from "@/data/provider/useStored";
import { CATEGORY_ACTIVE_KEY, CATEGORY_REQUEST_KEY, CURRENT_PROVIDER_ID, CategoryRequest, INITIAL_CATEGORY_REQUESTS } from "@/data/provider/businessData";
import { CATEGORY_INFO, formatDate } from "@/data/customerData";
import { getStoredServices, Service } from "@/data/servicesData";

const REQ_VARIANT = { Pending: "warning", Approved: "success", Rejected: "danger" } as const;

export default function ServiceCategories() {
  const [services, setServices] = useState<Service[]>([]);
  const [disabled, setDisabled] = useStored<string[]>(CATEGORY_ACTIVE_KEY, []);
  const [requests, setRequests] = useStored<CategoryRequest[]>(CATEGORY_REQUEST_KEY, INITIAL_CATEGORY_REQUESTS);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => setServices(getStoredServices().filter((s) => s.provider.id === CURRENT_PROVIDER_ID)), []);

  const stats = (cat: string) => {
    const list = services.filter((s) => s.category === cat);
    const avg = list.length ? list.reduce((a, s) => a + s.rating, 0) / list.length : 0;
    return { count: list.length, avg };
  };

  const send = () => {
    if (name.trim().length < 3) return toast.error("Enter a category name");
    setRequests((p) => [{ id: `cr-${Date.now()}`, name: name.trim(), reason: reason.trim() || "—", status: "Pending", date: "2026-11-26" }, ...p]);
    setOpen(false); setName(""); setReason("");
    toast.success("Request sent to ServiceHub admin");
  };

  return (
    <DashboardPage>
      <PageHeader title="Service Categories" description="Turn categories on or off and request new ones."
        actions={<Button className="gap-1.5 rounded-xl" onClick={() => setOpen(true)}><FolderPlus className="h-4 w-4" />Request category</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {CATEGORY_INFO.map((c) => {
          const { count, avg } = stats(c.name);
          const on = !disabled.includes(c.slug);
          return (
            <div key={c.slug} className={`overflow-hidden rounded-2xl border bg-card shadow-sm transition-opacity ${on ? "border-border" : "border-dashed opacity-70"}`}>
              <div className="relative h-28">
                <Image src={c.image} alt={c.name} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                  <h3 className="text-base font-bold text-white">{c.name}</h3>
                  <Switch checked={on} onCheckedChange={(v) => { setDisabled((p) => (v ? p.filter((x) => x !== c.slug) : [...p, c.slug])); toast.success(`${c.name} ${v ? "enabled" : "disabled"}`); }} aria-label={`Toggle ${c.name}`} />
                </div>
              </div>
              <div className="space-y-3 p-4">
                <p className="text-xs text-muted-foreground">{c.description}</p>
                <div className="flex flex-wrap gap-1.5">{c.subcategories.map((s) => <span key={s} className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">{s}</span>)}</div>
                <div className="flex items-center justify-between border-t border-border/60 pt-3 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground"><Layers className="h-3.5 w-3.5" />{count} {count === 1 ? "service" : "services"}</span>
                  <span className="flex items-center gap-1 font-semibold">{avg ? <><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{avg.toFixed(1)}</> : <span className="font-normal text-muted-foreground">No ratings yet</span>}</span>
                  <Link href="/provider/p_services" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">Manage <ArrowRight className="h-3 w-3" /></Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SectionCard title="Category requests" description="New categories are reviewed by the ServiceHub team.">
        {requests.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet.</p> : (
          <ul className="divide-y divide-border/60">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-semibold">{r.name}</p><p className="text-xs text-muted-foreground">{r.reason}</p></div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">{formatDate(r.date)}<Badge variant={REQ_VARIANT[r.status]}>{r.status}</Badge></div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Request a new category</DialogTitle><DialogDescription>Tell us what service you want to offer. We usually reply within 2 business days.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <Field label="Category name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Solar Panel Cleaning" /></Field>
            <Field label="Why do you need it?"><Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Briefly describe the demand or your experience." /></Field>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={send}>Send request</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}
