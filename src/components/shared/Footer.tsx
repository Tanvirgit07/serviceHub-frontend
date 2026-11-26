"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import Logo from "@/components/shared/Logo";
import {
  MapPin, Phone, Mail, Clock, Send, ArrowUpRight, Facebook, Instagram, Twitter, Linkedin,
} from "lucide-react";

const TOP_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Categories", href: "/categories" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

const SERVICE_LINKS = [
  { label: "AC Repair", href: "/services?category=Appliances" },
  { label: "Home Cleaning", href: "/services?category=Cleaning" },
  { label: "Plumbing", href: "/services?category=Plumbing" },
  { label: "Electrical", href: "/services?category=Electrical" },
  { label: "Painting", href: "/services?category=Painting" },
];

const SOCIALS = [
  { label: "Facebook", icon: Facebook },
  { label: "Instagram", icon: Instagram },
  { label: "Twitter", icon: Twitter },
  { label: "LinkedIn", icon: Linkedin },
];

const linkCls = "transition-colors hover:text-white";

export default function Footer() {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState("");

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error("Please enter a valid email address");
    toast.success("Thanks for subscribing!");
    setEmail("");
  };

  return (
    <footer className="bg-zinc-950 text-zinc-300">
      <div className="h-1 bg-primary" aria-hidden="true" />
      <div className="container mx-auto px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-4">
            <Logo href="/" size="md" inverted />
            <p className="max-w-sm text-sm leading-relaxed text-zinc-400">
              Connecting you with verified professionals for home and office repairs, maintenance and cleaning — booked in minutes, backed by a satisfaction guarantee.
            </p>
            <div className="flex items-center gap-2.5">
              {SOCIALS.map(({ label, icon: Icon }) => (
                <a key={label} href="#" aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-zinc-300 transition-colors hover:bg-primary hover:text-white">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Top links */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Top Links</h4>
            <span className="mt-2 block h-0.5 w-8 bg-primary" />
            <ul className="mt-5 space-y-2.5 text-sm">
              {TOP_LINKS.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
            </ul>
          </div>

          {/* Services */}
          <div className="lg:col-span-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Our Services</h4>
            <span className="mt-2 block h-0.5 w-8 bg-primary" />
            <ul className="mt-5 space-y-2.5 text-sm">
              {SERVICE_LINKS.map((l) => <li key={l.label}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
            </ul>
          </div>

          {/* Contact + newsletter */}
          <div className="sm:col-span-2 lg:col-span-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Contact</h4>
            <span className="mt-2 block h-0.5 w-8 bg-primary" />
            <ul className="mt-5 space-y-3 text-sm">
              <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />House 12, Road 5, Banani, Dhaka 1213</li>
              <li className="flex items-center gap-2.5"><Phone className="h-4 w-4 shrink-0 text-primary" /><a href="tel:+8801700000000" className={linkCls}>+880 1700-000000</a></li>
              <li className="flex items-center gap-2.5"><Mail className="h-4 w-4 shrink-0 text-primary" /><a href="mailto:support@servicehub.com" className={linkCls}>support@servicehub.com</a></li>
              <li className="flex items-center gap-2.5"><Clock className="h-4 w-4 shrink-0 text-primary" />Sat – Thu, 9:00 AM – 8:00 PM</li>
            </ul>
            <form onSubmit={subscribe} className="mt-5 flex items-center gap-2 rounded-full bg-zinc-900 p-1.5 ring-1 ring-zinc-800 focus-within:ring-primary">
              <label htmlFor="footer-news" className="sr-only">Email address</label>
              <input id="footer-news" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email for offers"
                className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none" />
              <button type="submit" aria-label="Subscribe" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Provider strip */}
        <div className="mt-12 flex flex-col items-start justify-between gap-3 rounded-2xl bg-zinc-900 p-5 ring-1 ring-zinc-800 sm:flex-row sm:items-center">
          <p className="text-sm text-zinc-400"><span className="font-semibold text-white">Are you a professional?</span> Join ServiceHub and grow your business.</p>
          <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            <Link href="/provider/p_services/create" className="inline-flex items-center gap-1 text-white hover:text-primary">Become a Partner <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            <Link href="/provider/dashboard" className={linkCls}>Partner Dashboard</Link>
            <Link href="/signin" className={linkCls}>Sign in</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-800">
        <div className="container mx-auto flex flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {year} ServiceHub. All rights reserved.</p>
          <nav aria-label="Legal" className="flex items-center gap-5">
            <Link href="/terms" className={linkCls}>Terms</Link>
            <Link href="/privacy" className={linkCls}>Privacy</Link>
            <Link href="/faq" className={linkCls}>FAQ</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
