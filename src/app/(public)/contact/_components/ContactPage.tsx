"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Loader2,
  Send,
  ArrowRight,
  Navigation,
  MessageCircleQuestion,
  Headset,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CURRENT_CUSTOMER } from "@/data/customerData";

const ADDRESS_LINES = ["Level 5, Gulshan Avenue", "Dhaka 1212, Bangladesh"];
const MAP_QUERY = "Gulshan Avenue, Dhaka 1212, Bangladesh";
const MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&z=15&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;
const DIRECTIONS_LINK = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAP_QUERY)}`;

const INFO = [
  { icon: Mail, title: "Email us", lines: ["support@servicehub.com"], href: "mailto:support@servicehub.com" },
  { icon: Phone, title: "Call us", lines: ["+880 1700-000000"], href: "tel:+8801700000000" },
  { icon: MapPin, title: "Visit us", lines: ADDRESS_LINES, href: MAP_LINK },
  { icon: Clock, title: "Support hours", lines: ["Sat – Thu: 9 AM – 8 PM", "Friday: Closed"] },
];

const fieldClass = "h-14 rounded-xl bg-background px-4 text-base";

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

  const error = (k: keyof typeof form) =>
    errors[k] && <p className="mt-1.5 text-xs font-medium text-destructive">{errors[k]}</p>;

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="border-b border-border/60 bg-muted/30 pb-24 pt-14 text-center sm:pb-28 sm:pt-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" /> Contact us
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            We’d love to hear from you
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
            Questions about a booking or your account? Send us a message and our team will get back to you shortly.
          </p>
        </div>
      </section>

      {/* Info cards (overlap hero) */}
      <div className="container relative z-10 mx-auto -mt-14 px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INFO.map((i) => {
            const Body = (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-foreground transition-colors group-hover:bg-foreground group-hover:text-background">
                  <i.icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-sm font-bold text-foreground">{i.title}</p>
                <div className="mt-1 space-y-0.5">
                  {i.lines.map((l) => (
                    <p key={l} className="text-sm text-muted-foreground">{l}</p>
                  ))}
                </div>
              </>
            );
            const cls =
              "group rounded-3xl border border-border/70 bg-card p-6 shadow-md transition-all hover:-translate-y-1 hover:shadow-xl";
            return i.href ? (
              <a key={i.title} href={i.href} target={i.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={cls}>
                {Body}
              </a>
            ) : (
              <div key={i.title} className={cls}>{Body}</div>
            );
          })}
        </div>
      </div>

      {/* Form + side */}
      <div className="container mx-auto grid gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1fr_380px] lg:px-8">
        <form onSubmit={submit} noValidate className="rounded-[2rem] border border-border bg-card p-6 shadow-sm sm:p-10">
          <h2 className="text-2xl font-extrabold tracking-tight">Send us a message</h2>
          <p className="mt-1 text-sm text-muted-foreground">Fill in the form and we’ll reply within one business day.</p>

          <div className="mt-8 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label htmlFor="c-name" className="text-sm font-semibold">Full name</Label>
                <Input id="c-name" className={`mt-2 ${fieldClass}`} placeholder={CURRENT_CUSTOMER.name} value={form.name} onChange={(e) => set("name", e.target.value)} />
                {error("name")}
              </div>
              <div>
                <Label htmlFor="c-email" className="text-sm font-semibold">Email</Label>
                <Input id="c-email" type="email" className={`mt-2 ${fieldClass}`} placeholder="you@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} />
                {error("email")}
              </div>
            </div>
            <div>
              <Label htmlFor="c-subject" className="text-sm font-semibold">Subject</Label>
              <Input id="c-subject" className={`mt-2 ${fieldClass}`} placeholder="How can we help?" value={form.subject} onChange={(e) => set("subject", e.target.value)} />
              {error("subject")}
            </div>
            <div>
              <Label htmlFor="c-message" className="text-sm font-semibold">Message</Label>
              <Textarea id="c-message" className="mt-2 min-h-[200px] rounded-xl bg-background p-4 text-base" placeholder="Tell us a little more…" value={form.message} onChange={(e) => set("message", e.target.value)} />
              {error("message")}
            </div>
            <Button type="submit" disabled={sending} size="lg" className="h-14 w-full gap-2 rounded-xl text-base font-semibold sm:w-auto sm:px-10">
              {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              Send message
            </Button>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="rounded-3xl bg-foreground p-7 text-background">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-background/10"><Headset className="h-6 w-6" /></span>
            <h3 className="mt-5 text-xl font-extrabold">Need help right away?</h3>
            <p className="mt-2 text-sm leading-relaxed text-background/70">
              Our support team is available six days a week. Call us for urgent booking or payment issues.
            </p>
            <a href="tel:+8801700000000" className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-background text-sm font-semibold text-foreground hover:opacity-90">
              <Phone className="h-4 w-4" /> +880 1700-000000
            </a>
          </div>

          <div className="rounded-3xl border border-border bg-card p-7">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted"><MessageCircleQuestion className="h-6 w-6" /></span>
            <h3 className="mt-5 text-lg font-bold">Looking for quick answers?</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">Most questions about bookings, payments and refunds are answered in our FAQ.</p>
            <Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-foreground hover:underline">
              Visit the FAQ <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Map */}
      <section className="border-t border-border/60 bg-muted/30 py-14 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Our location</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Find us on the map</h2>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-border shadow-lg">
            <iframe
              title="ServiceHub office location on Google Maps"
              src={MAP_EMBED}
              className="h-[420px] w-full border-0 sm:h-[520px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />

            {/* Location card */}
            <div className="border-t border-border bg-card p-6 sm:absolute sm:left-6 sm:top-6 sm:w-[320px] sm:rounded-3xl sm:border sm:shadow-xl">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-foreground text-background"><MapPin className="h-5 w-5" /></span>
              <h3 className="mt-4 text-lg font-bold">ServiceHub HQ</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {ADDRESS_LINES.map((l) => (<span key={l} className="block">{l}</span>))}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" /> Sat – Thu · 9 AM – 8 PM</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={DIRECTIONS_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90">
                  <Navigation className="h-4 w-4" /> Directions
                </a>
                <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-semibold hover:bg-muted">
                  Open in Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
