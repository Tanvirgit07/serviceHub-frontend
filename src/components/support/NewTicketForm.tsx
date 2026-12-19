"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSupportMutations } from "@/features/support/hooks";
import type { Attachment, Ticket } from "@/features/support/api";
import { AttachmentPicker } from "./Attachments";
import { textToHtml } from "./helpers";

export const CUSTOMER_CATEGORIES = ["Booking", "Payment", "Provider conduct", "Account", "Technical", "Other"];
export const PROVIDER_CATEGORIES = ["Payouts", "Verification", "Orders", "Customer dispute", "Subscription", "Technical issue", "Other"];
const NONE = "none";

/** Create-ticket form shared by the customer page and the provider dialog. */
export default function NewTicketForm({ categories, orders, initialOrderId, onCreated, onCancel }: {
  categories: string[]; orders: { id: string; number: string; label: string }[]; initialOrderId?: string; onCreated: (t: Ticket) => void; onCancel?: () => void;
}) {
  const { create } = useSupportMutations();
  const [category, setCategory] = useState(categories[0]!);
  const [orderId, setOrderId] = useState(initialOrderId ?? NONE);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errors = {};
    if (subject.trim().length < 5) er.subject = "Please enter a subject (at least 5 characters).";
    if (message.trim().length < 15) er.message = "Please describe the issue in a bit more detail (15+ characters).";
    setErrors(er);
    if (Object.keys(er).length) { toast.error("Please fix the highlighted fields"); return; }
    create.mutate({ category, subject: subject.trim(), message: textToHtml(message), orderId: orderId === NONE ? undefined : orderId, attachments: files }, { onSuccess: onCreated });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Category</Label>
          <Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Category" className="h-9 rounded-md text-sm"><SelectValue /></SelectTrigger><SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Related order (optional)</Label>
          <Select value={orderId} onValueChange={setOrderId}><SelectTrigger aria-label="Related order" className="h-9 rounded-md text-sm"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={NONE}>None</SelectItem>{orders.map((o) => <SelectItem key={o.id} value={o.id}>{o.number} · {o.label}</SelectItem>)}</SelectContent></Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tk-subject" className="text-xs font-semibold">Subject</Label>
        <Input id="tk-subject" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} placeholder="Short summary" aria-invalid={!!errors.subject} className="h-9 rounded-md text-sm" />
        {errors.subject && <p className="text-xs text-destructive">{errors.subject}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tk-msg" className="text-xs font-semibold">Description</Label>
        <Textarea id="tk-msg" value={message} maxLength={5000} onChange={(e) => setMessage(e.target.value)} placeholder="What happened? Include dates, amounts or anything that helps us check." aria-invalid={!!errors.message} className="min-h-[120px] rounded-md text-sm" />
        {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
      </div>
      <AttachmentPicker value={files} onChange={setFiles} disabled={create.isPending} />
      <div className="flex justify-end gap-2 border-t border-border/60 pt-4">
        {onCancel && <Button type="button" variant="outline" className="h-9 rounded-md px-4 text-xs font-semibold" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" className="h-9 gap-1.5 rounded-md bg-slate-900 px-5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900" disabled={create.isPending}>{create.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Submit ticket</Button>
      </div>
    </form>
  );
}
