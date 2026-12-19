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
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

const ADDRESS_LINES = ["Level 5, Gulshan Avenue", "Dhaka 1212, Bangladesh"];
const MAP_QUERY = "Gulshan Avenue, Dhaka 1212, Bangladesh";
const MAP_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&z=15&output=embed`;
const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;
const DIRECTIONS_LINK = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(MAP_QUERY)}`;

const INFO = [
  { icon: Mail, title: "Email us", lines: ["ahmmedtanvir009@gmail.com"], href: "mailto:ahmmedtanvir009@gmail.com" },
  { icon: Phone, title: "Call us", lines: ["+880 1700-000000"], href: "tel:+8801700000000" },
  { icon: MapPin, title: "Visit us", lines: ADDRESS_LINES, href: MAP_LINK },
  { icon: Clock, title: "Support hours", lines: ["Sat – Thu: 9 AM – 8 PM", "Friday: Closed"] },
];

const TOPICS = ["Booking issue", "Payment & refund", "Provider inquiry", "Account help", "Feedback"] as const;

const fieldClass =
  "h-11 rounded-xl border border-border/80 bg-muted/35 px-3.5 text-sm transition-colors placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/15";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const set = (k: keyof typeof form, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    setErrors((p) => ({ ...p, [k]: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (form.name.trim().length < 2) err.name = "Please enter your name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Enter a valid email address";
    if (form.subject.trim().length < 3) err.subject = "Please add a subject";
    if (form.message.trim().length < 10) err.message = "Message should be at least 10 characters";
    setErrors(err);
    if (Object.keys(err).length) return;
    setSending(true);
    try {
      const res = await fetch(`${BASE_URL}/public/platform/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });
      const json = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) throw new Error(json?.message || "Could not send message. Please try again.");
      setForm({ name: "", email: "", subject: "", message: "" });
      toast.success(json?.message || "Message sent! We will get back to you shortly.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send message. Please try again.");
    } finally {
      setSending(false);
    }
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
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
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
              "group rounded-xl border border-border/80 bg-card p-6 transition-colors hover:border-primary/40";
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
        <form onSubmit={submit} noValidate className="rounded-xl border border-border/80 bg-card p-6 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-primary">
                <Mail className="h-3.5 w-3.5" />
                Direct Message
              </span>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight">Send us a message</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose a topic or describe your question — we&apos;ll reply within one business day.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Fast response
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {/* Quick topic selector */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick topic (optional)
              </Label>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {TOPICS.map((topic) => {
                  const active = form.subject === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => set("subject", active ? "" : topic)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/80 bg-muted/35 text-foreground/80 hover:border-primary/50 hover:text-primary"
                      }`}
                    >
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="c-name" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Full name
                </Label>
                <Input
                  id="c-name"
                  className={`mt-2 ${fieldClass}`}
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
                {error("name")}
              </div>
              <div>
                <Label htmlFor="c-email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Email address
                </Label>
                <Input
                  id="c-email"
                  type="email"
                  className={`mt-2 ${fieldClass}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
                {error("email")}
              </div>
            </div>

            <div>
              <Label htmlFor="c-subject" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Subject
              </Label>
              <Input
                id="c-subject"
                className={`mt-2 ${fieldClass}`}
                placeholder="How can we help?"
                value={form.subject}
                onChange={(e) => set("subject", e.target.value)}
              />
              {error("subject")}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="c-message" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Message
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  {form.message.trim().length} chars
                </span>
              </div>
              <Textarea
                id="c-message"
                className="mt-2 min-h-[160px] rounded-xl border border-border/80 bg-muted/35 p-3.5 text-sm transition-colors placeholder:text-muted-foreground focus-visible:border-primary/50 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/15"
                placeholder="Share your booking ID or details so we can help faster…"
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
              />
              {error("message")}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-muted-foreground">
                By submitting, you agree to be contacted regarding your inquiry.
              </p>
              <Button
                type="submit"
                disabled={sending}
                size="lg"
                className="h-11 w-full gap-2 rounded-xl px-7 text-sm font-semibold shadow-none sm:w-auto"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send message
              </Button>
            </div>
          </div>
        </form>

        <aside className="space-y-5">
          <div className="rounded-xl bg-foreground p-7 text-background">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-background/10">
              <Headset className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-xl font-extrabold">Need help right away?</h3>
            <p className="mt-2 text-sm leading-relaxed text-background/75">
              Our support team is available six days a week. Call us for urgent booking or payment issues.
            </p>
            <a href="tel:+8801700000000" className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-background text-sm font-semibold text-foreground transition-opacity hover:opacity-90">
              <Phone className="h-4 w-4" /> +880 1700-000000
            </a>
          </div>

          <div className="rounded-xl border border-border/80 bg-card p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageCircleQuestion className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-lg font-bold">Looking for quick answers?</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">Most questions about bookings, payments and refunds are answered in our FAQ.</p>
            <Link href="/faq" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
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

          <div className="relative overflow-hidden rounded-xl border border-border/80">
            <iframe
              title="ServiceHub office location on Google Maps"
              src={MAP_EMBED}
              className="h-[420px] w-full border-0 sm:h-[520px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />

            {/* Location card */}
            <div className="border-t border-border bg-card p-6 sm:absolute sm:left-6 sm:top-6 sm:w-[320px] sm:rounded-xl sm:border">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-foreground text-background"><MapPin className="h-5 w-5" /></span>
              <h3 className="mt-4 text-lg font-bold">ServiceHub HQ</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {ADDRESS_LINES.map((l) => (<span key={l} className="block">{l}</span>))}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" /> Sat – Thu · 9 AM – 8 PM</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={DIRECTIONS_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90">
                  <Navigation className="h-4 w-4" /> Directions
                </a>
                <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-lg border border-border px-5 text-sm font-semibold hover:bg-muted">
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
