"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Phone,
  Mail,
  MapPin,
  Eye,
  X,
  Users,
  UserCheck,
  DollarSign,
  Calendar,
  ShoppingBag,
  HeartHandshake,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PCustomerDetails, { CustomerRecord } from "./PCustomerDetails";
import { INITIAL_CUSTOMERS, segmentOf } from "@/data/provider/crmData";
import { DashboardPage } from "@/components/customer/PageHeader";
import { cn } from "@/lib/utils";

type ClientFilter = "ALL" | "Repeat Client" | "Active Client" | "New Client" | "VIP" | "AT_RISK";
type SortOption = "highest-spend" | "most-bookings" | "recently-active" | "name-asc";

const BADGE: Record<CustomerRecord["status"], string> = {
  "Repeat Client": "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  "Active Client": "bg-primary/10 text-primary",
  "New Client": "bg-blue-500/10 text-blue-600 dark:text-blue-400",
};
const DOT: Record<CustomerRecord["status"], string> = {
  "Repeat Client": "bg-emerald-500",
  "Active Client": "bg-primary",
  "New Client": "bg-blue-500",
};

export default function ProviderCustomers() {
  const [customers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<ClientFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("highest-spend");
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  const totalClients = customers.length;
  const repeatClients = customers.filter((c) => c.status === "Repeat Client").length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const totalOrders = customers.reduce((sum, c) => sum + c.totalBookings, 0);

  const filteredCustomers = useMemo(() => {
    return customers
      .filter((customer) => {
        const query = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !query ||
          customer.name.toLowerCase().includes(query) ||
          customer.phone.toLowerCase().includes(query) ||
          customer.email.toLowerCase().includes(query) ||
          customer.address.toLowerCase().includes(query) ||
          customer.lastService.toLowerCase().includes(query) ||
          customer.bookings.some((b) => b.orderNumber.toLowerCase().includes(query));

        const matchesFilter =
          filterStatus === "ALL" ||
          (filterStatus === "VIP"
            ? segmentOf(customer) === "VIP"
            : filterStatus === "AT_RISK"
            ? segmentOf(customer) === "AT_RISK"
            : customer.status === filterStatus);

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (sortBy === "highest-spend") return b.totalSpent - a.totalSpent;
        if (sortBy === "most-bookings") return b.totalBookings - a.totalBookings;
        if (sortBy === "recently-active") return new Date(b.lastServiceDate).getTime() - new Date(a.lastServiceDate).getTime();
        return a.name.localeCompare(b.name);
      });
  }, [customers, searchQuery, filterStatus, sortBy]);

  const tabs = [
    { key: "ALL", label: "All clients", count: totalClients },
    { key: "Repeat Client", label: "Repeat", count: repeatClients },
    { key: "Active Client", label: "Active", count: customers.filter((c) => c.status === "Active Client").length },
    { key: "New Client", label: "New", count: customers.filter((c) => c.status === "New Client").length },
    { key: "VIP", label: "VIP", count: customers.filter((c) => segmentOf(c) === "VIP").length },
    { key: "AT_RISK", label: "At risk", count: customers.filter((c) => segmentOf(c) === "AT_RISK").length },
  ] as const;

  const hasFilters = searchQuery !== "" || filterStatus !== "ALL";
  const reset = () => { setSearchQuery(""); setFilterStatus("ALL"); };

  const STATS = [
    { icon: Users, label: "Total clients", value: String(totalClients), hint: undefined as string | undefined },
    { icon: UserCheck, label: "Repeat clients", value: String(repeatClients), hint: `${Math.round((repeatClients / Math.max(totalClients, 1)) * 100)}% of all clients` },
    { icon: DollarSign, label: "Customer spend", value: `$${totalRevenue}`, hint: undefined },
    { icon: ShoppingBag, label: "Total orders", value: String(totalOrders), hint: undefined },
  ];

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">Customers who have booked your services, their order histories and lifetime stats.</p>
        </div>
        <Button asChild className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold">
          <Link href="/provider/p_crm"><HeartHandshake className="h-4 w-4" />Open CRM</Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-xl border border-border/70 bg-card p-4 sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              {s.hint && <p className="mt-0.5 truncate text-xs text-muted-foreground/80">{s.hint}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="space-y-4 rounded-xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by name, phone, email, address or service..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search customers"
              className="h-10 rounded-lg border-border/70 bg-muted/30 pl-11 pr-11 text-sm"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
            <SelectTrigger aria-label="Sort customers" className="h-12 w-full rounded-xl text-sm lg:w-[200px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="highest-spend">Highest spent</SelectItem>
              <SelectItem value="most-bookings">Most bookings</SelectItem>
              <SelectItem value="recently-active">Recently active</SelectItem>
              <SelectItem value="name-asc">Name (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((t) => (
              <button key={t.key} type="button" onClick={() => setFilterStatus(t.key)}
                className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all",
                  filterStatus === t.key ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground")}>
                {t.label}
                <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", filterStatus === t.key ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-bold text-foreground">{filteredCustomers.length}</span> of {totalClients}
            {hasFilters && (
              <button type="button" onClick={reset} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                <X className="h-3.5 w-3.5" />Clear filters
              </button>
            )}
          </p>
        </div>
      </div>

      {/* List */}
      {filteredCustomers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Users className="h-7 w-7" /></div>
          <h3 className="mt-4 text-lg font-bold text-foreground">No customers found</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">No client records match your current filter or search.</p>
          {hasFilters && <Button variant="outline" onClick={reset} className="mt-5 h-10 rounded-xl">Reset filters</Button>}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredCustomers.map((customer) => {
            const initials = customer.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
            const isVip = segmentOf(customer) === "VIP";
            return (
              <article key={customer.id} className="group flex flex-col gap-5 rounded-xl border border-border/70 bg-card p-5 transition-all hover:border-slate-400 dark:hover:border-slate-600 sm:p-6">
                {/* Identity */}
                <div className="flex items-start gap-4">
                  <Avatar className="h-14 w-14 shrink-0 border border-border/80">
                    {customer.avatar && <AvatarImage src={customer.avatar} alt={customer.name} />}
                    <AvatarFallback className="bg-primary/10 text-base font-bold text-primary">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button onClick={() => setSelectedCustomer(customer)} className="truncate text-left text-lg font-bold text-foreground transition-colors hover:text-primary">{customer.name}</button>
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", BADGE[customer.status])}>
                        <span className={cn("h-1.5 w-1.5 rounded-full", DOT[customer.status])} />{customer.status}
                      </span>
                      {isVip && <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-0.5 text-xs font-bold text-violet-600 dark:text-violet-400"><Crown className="h-3 w-3" />VIP</span>}
                    </div>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <a href={`tel:${customer.phone}`} className="flex items-center gap-2 transition-colors hover:text-foreground"><Phone className="h-3.5 w-3.5 shrink-0 text-primary" />{customer.phone}</a>
                      <a href={`mailto:${customer.email}`} className="flex items-center gap-2 transition-colors hover:text-foreground"><Mail className="h-3.5 w-3.5 shrink-0 text-primary" /><span className="truncate">{customer.email}</span></a>
                      <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{customer.address}</span></p>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-muted/40 p-3 text-center">
                    <p className="text-xs text-muted-foreground">Orders</p>
                    <p className="mt-0.5 text-lg font-extrabold text-foreground">{customer.totalBookings}</p>
                  </div>
                  <div className="rounded-xl bg-muted/40 p-3 text-center">
                    <p className="text-xs text-muted-foreground">Spend</p>
                    <p className="mt-0.5 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">${customer.totalSpent}</p>
                  </div>
                  <div className="rounded-xl bg-muted/40 p-3 text-center">
                    <p className="text-xs text-muted-foreground">Since</p>
                    <p className="mt-1 text-sm font-bold text-foreground">{customer.joinedDate}</p>
                  </div>
                </div>

                {/* Last service + actions */}
                <div className="mt-auto flex flex-col gap-4 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last service booked</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-foreground">{customer.lastService}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" />{customer.lastServiceDate}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Button asChild variant="outline" size="icon" className="h-10 w-10 rounded-xl" title={`Call ${customer.name}`}>
                      <a href={`tel:${customer.phone}`} aria-label={`Call ${customer.name}`}><Phone className="h-4 w-4" /></a>
                    </Button>
                    <Button asChild variant="outline" size="icon" className="h-10 w-10 rounded-xl hover:text-primary" title="Open in CRM">
                      <Link href="/provider/p_crm" aria-label="Open in CRM"><HeartHandshake className="h-4 w-4" /></Link>
                    </Button>
                    <Button onClick={() => setSelectedCustomer(customer)} className="h-10 gap-2 rounded-xl px-5 text-sm font-semibold" title="View customer details">
                      <Eye className="h-4 w-4" />Details
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PCustomerDetails isOpen={!!selectedCustomer} onClose={() => setSelectedCustomer(null)} customer={selectedCustomer} />
    </DashboardPage>
  );
}
