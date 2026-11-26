"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, Clock, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CURRENT_CUSTOMER } from "@/data/customerData";

const INFO = [
  { icon: Mail, title: "Email", lines: ["support@servicehub.com"] },
  { icon: Phone, title: "Phone", lines: ["+880 1700-000000"] },
  { icon: MapPin, title: "Office", lines: ["Level 5, Gulshan Avenue", "Dhaka 1212, Bangladesh"] },
  { icon: Clock, title: "Support hours", lines: ["Sat – Thu: 9 AM – 8 PM", "Friday: Closed"] },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const set = (k: keyof typeof form, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = "Please enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Enter a valid email address";
    if (form.subject.trim().length < 3) err.subject = "Please add a subject";
    if (form.message.trim().length < 10) err.message = "Message should be at least 10 characters";
    setErrors(err);
    if (Object.keys(err).length) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setForm({ name: "", email: "", subject: "", message: "" });
      toast.success("Message sent! We will get back to you shortly.");
    }, 900);
  };

  const field = (k: keyof typeof form) => errors[k] && <p className="mt-1 text-[11px] text-destructive">{errors[k]}</p>;

  return (
    <div className="bg-background">
      <section className="border-b border-border/60 bg-muted/30 py-12 sm:py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Contact us</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">We’d love to hear from you</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">Questions about a booking or your account? Send us a message and we’ll help.</p>
        </div>
      </section>

      <div className="container mx-auto grid gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_380px] lg:px-8">
        <form onSubmit={submit} noValidate className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <div><Label htmlFor="c-name">Full name</Label><Input id="c-name" className="mt-1.5" placeholder={CURRENT_CUSTOMER.name} value={form.name} onChange={(e) => set("name", e.target.value)} />{field("name")}</div>
            <div><Label htmlFor="c-email">Email</Label><Input id="c-email" type="email" className="mt-1.5" placeholder="you@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} />{field("email")}</div>
          </div>
          <div><Label htmlFor="c-subject">Subject</Label><Input id="c-subject" className="mt-1.5" placeholder="How can we help?" value={form.subject} onChange={(e) => set("subject", e.target.value)} />{field("subject")}</div>
          <div><Label htmlFor="c-message">Message</Label><Textarea id="c-message" className="mt-1.5 min-h-[140px]" placeholder="Tell us a little more…" value={form.message} onChange={(e) => set("message", e.target.value)} />{field("message")}</div>
          <Button type="submit" disabled={sending} className="gap-2">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send message
          </Button>
        </form>

        <aside className="space-y-4">
          {INFO.map((i) => (
            <div key={i.title} className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><i.icon className="h-5 w-5" /></div>
              <div><p className="text-sm font-semibold">{i.title}</p>{i.lines.map((l) => <p key={l} className="text-sm text-muted-foreground">{l}</p>)}</div>
            </div>
          ))}
          <div className="rounded-2xl bg-emerald-500/10 p-5 text-sm">
            <p className="font-semibold">Looking for quick answers?</p>
            <Link href="/faq" className="mt-1 inline-block font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">Visit the FAQ →</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
