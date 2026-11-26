"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import type { SupportTicket } from "@/data/customerData";
import { getStoredTickets, saveStoredTickets } from "../../_components/ticketStore";

const CATEGORIES: SupportTicket["category"][] = ["Booking", "Payment", "Provider", "Account", "Other"];
const NONE = "none";

export default function NewTicketForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [category, setCategory] = useState<SupportTicket["category"]>("Booking");
  const [order, setOrder] = useState(NONE);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ subject?: string; description?: string }>({});
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrders(getStoredOrders());
    const o = params.get("order");
    if (o) setOrder(o);
  }, [params]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {};
    if (subject.trim().length < 5) er.subject = "Please enter a subject (at least 5 characters).";
    if (description.trim().length < 15) er.description = "Please describe the issue in a bit more detail (15+ characters).";
    setErrors(er);
    if (Object.keys(er).length) return;

    const tickets = getStoredTickets();
    let id = "";
    do { id = `TCK-${Math.floor(1000 + Math.random() * 9000)}`; } while (tickets.some((t) => t.id === id));
    const today = new Date().toISOString().split("T")[0];
    const ticket: SupportTicket = {
      id, subject: subject.trim(), category, orderNumber: order === NONE ? undefined : order,
      description: description.trim(), status: "OPEN", createdAt: today, updatedAt: today, attachments: files,
      conversation: [{ id: `c-${Date.now()}`, from: "customer", text: description.trim(), time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) }],
    };
    saveStoredTickets([ticket, ...tickets]);
    toast.success(`Ticket ${id} submitted`);
    router.push(`/account/support/${id}`);
  };

  return (
    <DashboardPage className="max-w-2xl">
      <Link href="/account/support" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to support</Link>
      <PageHeader title="Submit a ticket" description="Tell us what went wrong and we'll get back within 24 hours." />

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select value={category} onValueChange={(v) => setCategory(v as SupportTicket["category"])}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Related order (optional)</Label>
            <Select value={order} onValueChange={setOrder}>
              <SelectTrigger><SelectValue placeholder="Select an order" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>No related order</SelectItem>
                {orders.map((o) => <SelectItem key={o.id} value={o.orderNumber}>{o.orderNumber} — {o.serviceTitle}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tk-subject">Subject</Label>
          <Input id="tk-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary of the issue" />
          {errors.subject && <p className="text-[11px] text-destructive">{errors.subject}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tk-desc">Description</Label>
          <Textarea id="tk-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[140px]" placeholder="What happened? Include dates, amounts or anything that helps us investigate." />
          {errors.description && <p className="text-[11px] text-destructive">{errors.description}</p>}
        </div>

        <div className="space-y-2">
          <Label>Attachments</Label>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => { setFiles((p) => [...p, ...Array.from(e.target.files ?? []).map((f) => f.name)]); e.target.value = ""; }} />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" />Add files</Button>
            {files.map((f, i) => (
              <span key={`${f}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium">
                {f}
                <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button>
              </span>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
          <Button asChild variant="outline"><Link href="/account/support">Cancel</Link></Button>
          <Button type="submit">Submit ticket</Button>
        </div>
      </form>
    </DashboardPage>
  );
}
