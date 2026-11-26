import React from "react";
import Link from "next/link";
import { Wrench, Lock, X } from "lucide-react";

export const metadata = {
  title: "Book a Service - ServiceHub",
  description: "Secure booking and checkout on ServiceHub.",
};

/** Focused layout: no site navigation so customers stay inside the booking flow. */
export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Wrench className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">Service<span className="font-extrabold text-primary">Hub</span></span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
              <Lock className="h-3.5 w-3.5 text-emerald-600" /> Secure checkout
            </span>
            <Link href="/services" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" /> Exit
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="py-6 text-center text-xs text-muted-foreground">© {new Date().getFullYear()} ServiceHub. Need help? <Link href="/contact" className="underline underline-offset-2">Contact us</Link></footer>
    </div>
  );
}
