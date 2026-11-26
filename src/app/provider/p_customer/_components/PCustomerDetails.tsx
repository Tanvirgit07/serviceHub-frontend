"use client";

import React from "react";
import {
  Phone,
  Mail,
  MapPin,
  Calendar,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  DollarSign,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface CustomerBooking {
  orderNumber: string;
  serviceTitle: string;
  category: string;
  date: string;
  amount: number;
  status: "CONFIRMED" | "PENDING" | "COMPLETED" | "CANCELLED";
}

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  avatar?: string;
  joinedDate: string;
  totalBookings: number;
  totalSpent: number;
  lastService: string;
  lastServiceDate: string;
  status: "Repeat Client" | "Active Client" | "New Client";
  notes?: string;
  bookings: CustomerBooking[];
}

interface PCustomerDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerRecord | null;
}

const BOOKING_STYLE: Record<CustomerBooking["status"], { label: string; chip: string; dot: string }> = {
  CONFIRMED: { label: "Confirmed", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500" },
  PENDING: { label: "Pending", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400", dot: "bg-amber-500" },
  COMPLETED: { label: "Completed", chip: "bg-blue-500/10 text-blue-600 dark:text-blue-400", dot: "bg-blue-500" },
  CANCELLED: { label: "Cancelled", chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400", dot: "bg-rose-500" },
};

const CLIENT_CHIP: Record<CustomerRecord["status"], string> = {
  "Repeat Client": "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  "Active Client": "bg-primary/10 text-primary",
  "New Client": "bg-blue-500/10 text-blue-600 dark:text-blue-400",
};

export default function PCustomerDetails({ isOpen, onClose, customer }: PCustomerDetailsProps) {
  if (!customer) return null;

  const initials = customer.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-0 sm:max-w-2xl">
        {/* Header */}
        <DialogHeader className="bg-muted/30 p-6 text-left sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border border-border">
                {customer.avatar && <AvatarImage src={customer.avatar} alt={customer.name} />}
                <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">{initials}</AvatarFallback>
              </Avatar>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl font-extrabold text-foreground sm:text-2xl">{customer.name}</DialogTitle>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", CLIENT_CHIP[customer.status])}>{customer.status}</span>
                </div>
                <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span>Client since {customer.joinedDate}</span>
                  <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-4 w-4" />Verified customer
                  </span>
                </DialogDescription>
              </div>
            </div>
            <Button asChild className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold">
              <a href={`tel:${customer.phone}`}><Phone className="h-4 w-4" />Call</a>
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6 px-6 pb-2 sm:px-8">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: ShoppingBag, label: "Total bookings", value: String(customer.totalBookings), tone: "text-foreground" },
              { icon: DollarSign, label: "Total spend", value: `$${customer.totalSpent}`, tone: "text-emerald-600 dark:text-emerald-400" },
              { icon: Clock, label: "Latest order", value: customer.lastServiceDate, tone: "text-foreground" },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-4 text-center">
                <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><s.icon className="h-4 w-4" /></span>
                <p className={cn("mt-2 text-lg font-extrabold sm:text-xl", s.tone)}>{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Contact */}
          <section className="space-y-3 rounded-2xl border border-border/70 bg-card p-5">
            <h4 className="text-sm font-bold text-foreground">Contact & location</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Phone className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Phone number</p>
                  <a href={`tel:${customer.phone}`} className="text-sm font-semibold text-foreground hover:text-primary">{customer.phone}</a>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Mail className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Email address</p>
                  <a href={`mailto:${customer.email}`} className="block truncate text-sm font-semibold text-foreground hover:text-primary">{customer.email}</a>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground"><MapPin className="h-4 w-4 text-primary" />Service address</p>
                <a href={`https://maps.google.com/?q=${encodeURIComponent(customer.address)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  Google Maps <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="mt-2 text-sm font-medium leading-relaxed text-foreground">{customer.address}</p>
            </div>
          </section>

          {/* Notes */}
          {customer.notes && (
            <section className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-foreground"><Sparkles className="h-4 w-4 text-primary" />Preferences & notes</p>
              <p className="mt-2 text-sm italic leading-relaxed text-muted-foreground">&quot;{customer.notes}&quot;</p>
            </section>
          )}

          {/* History */}
          <section className="space-y-3 pb-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-foreground">Booking history <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{customer.bookings.length}</span></h4>
              <span className="text-xs text-muted-foreground">With your business</span>
            </div>
            <div className="space-y-3">
              {customer.bookings.map((booking, idx) => {
                const st = BOOKING_STYLE[booking.status];
                return (
                  <div key={idx} className="flex flex-col justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4 transition-colors hover:border-primary/30 sm:flex-row sm:items-center">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-foreground">{booking.orderNumber}</span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{booking.category}</span>
                        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold", st.chip)}>
                          <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />{st.label}
                        </span>
                      </div>
                      <h5 className="text-sm font-semibold text-foreground">{booking.serviceTitle}</h5>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" />{booking.date}</p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-lg font-extrabold text-foreground">${booking.amount}</p>
                      <p className="text-xs text-muted-foreground">{booking.status === "CANCELLED" ? "Refunded" : "Settled"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <DialogFooter className="border-t border-border/60 p-6 pt-4 sm:px-8">
          <Button variant="outline" onClick={onClose} className="h-11 rounded-xl px-6 text-sm">Close details</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
