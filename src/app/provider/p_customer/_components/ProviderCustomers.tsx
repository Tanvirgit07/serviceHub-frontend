"use client";

import React, { useState, useMemo } from "react";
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
  ArrowUpDown,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import PCustomerDetails, { CustomerRecord } from "./PCustomerDetails";
import Link from "next/link";
import { HeartHandshake } from "lucide-react";
import { INITIAL_CUSTOMERS, segmentOf } from "@/data/provider/crmData";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";

type ClientFilter = "ALL" | "Repeat Client" | "Active Client" | "New Client" | "VIP" | "AT_RISK";
type SortOption = "highest-spend" | "most-bookings" | "recently-active" | "name-asc";

export default function ProviderCustomers() {
  const [customers] = useState<CustomerRecord[]>(INITIAL_CUSTOMERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<ClientFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("highest-spend");

  // Selected customer for modal
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  // Compute lifetime metrics across all customers
  const totalClients = customers.length;
  const repeatClients = customers.filter((c) => c.status === "Repeat Client").length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const totalOrders = customers.reduce((sum, c) => sum + c.totalBookings, 0);

  // Filtered and sorted customers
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
        if (sortBy === "recently-active") {
          return new Date(b.lastServiceDate).getTime() - new Date(a.lastServiceDate).getTime();
        }
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        return 0;
      });
  }, [customers, searchQuery, filterStatus, sortBy]);

  const getClientBadgeClass = (status: CustomerRecord["status"]) => {
    switch (status) {
      case "Repeat Client":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
      case "Active Client":
        return "bg-primary/10 text-primary border-primary/20";
      case "New Client":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <DashboardPage>
      <div className="space-y-6">
        
        <PageHeader
          title="Customers"
          description="Customers who have booked your services, their order histories and lifetime stats."
          actions={
            <Button asChild variant="outline" className="gap-2 rounded-xl">
              <Link href="/provider/p_crm"><HeartHandshake className="h-4 w-4" />Open CRM</Link>
            </Button>
          }
        />

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total clients" value={totalClients} icon={Users} tone="blue" />
          <StatCard label="Repeat clients" value={repeatClients} hint={`${Math.round((repeatClients / totalClients) * 100)}% of all clients`} icon={UserCheck} tone="emerald" />
          <StatCard label="Customer spend" value={`$${totalRevenue}`} icon={DollarSign} tone="amber" />
          <StatCard label="Total orders" value={totalOrders} icon={ShoppingBag} tone="neutral" />
        </div>

        {/* Minimal Search & Filter Toolbar */}
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by client name, phone, address, or service..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9.5 pr-8 h-9 text-xs sm:text-sm rounded-xl bg-muted/30 border-border/70"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Tabs & Sort Selector */}
            <div className="flex flex-wrap items-center gap-2.5">
              
              {/* Filter Tabs */}
              <div className="flex items-center rounded-xl border border-border/70 bg-muted/30 p-1 text-xs">
                {(
                  [
                    { key: "ALL", label: "All Clients", count: totalClients },
                    { key: "Repeat Client", label: "Repeat", count: repeatClients },
                    {
                      key: "Active Client",
                      label: "Active",
                      count: customers.filter((c) => c.status === "Active Client").length,
                    },
                    {
                      key: "New Client",
                      label: "New",
                      count: customers.filter((c) => c.status === "New Client").length,
                    },
                    { key: "VIP", label: "VIP", count: customers.filter((c) => segmentOf(c) === "VIP").length },
                    { key: "AT_RISK", label: "At risk", count: customers.filter((c) => segmentOf(c) === "AT_RISK").length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setFilterStatus(tab.key)}
                    className={`px-3 py-1 rounded-lg font-medium transition-all ${
                      filterStatus === tab.key
                        ? "bg-card text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>

              {/* Sort Selector */}
              <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-card px-2.5 py-1.5 text-xs">
                <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="bg-transparent text-xs font-medium text-foreground outline-hidden cursor-pointer"
                >
                  <option value="highest-spend">Highest Spent</option>
                  <option value="most-bookings">Most Bookings</option>
                  <option value="recently-active">Recently Active</option>
                  <option value="name-asc">Name (A-Z)</option>
                </select>
              </div>

            </div>
          </div>
        </div>

        {/* Minimal Customer List */}
        {filteredCustomers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/80 bg-card/60 p-12 text-center space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
              <Users className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm sm:text-base font-bold text-foreground">
                No customers found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No client records match your current filter or search criteria.
              </p>
            </div>
            {(searchQuery || filterStatus !== "ALL") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setFilterStatus("ALL");
                }}
                className="text-xs rounded-xl"
              >
                Reset Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden divide-y divide-border/60">
            {filteredCustomers.map((customer) => {
              const initials = customer.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);

              return (
                <div
                  key={customer.id}
                  className="p-4 sm:p-5 hover:bg-muted/20 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Customer Identification & Contact */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <Avatar className="h-12 w-12 border border-border/80 shrink-0">
                      {customer.avatar && (
                        <AvatarImage src={customer.avatar} alt={customer.name} />
                      )}
                      <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                        {initials}
                      </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="font-bold text-sm sm:text-base text-foreground hover:text-primary transition-colors text-left truncate"
                        >
                          {customer.name}
                        </button>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${getClientBadgeClass(
                            customer.status
                          )}`}
                        >
                          {customer.status}
                        </span>
                        {segmentOf(customer) === "VIP" && (
                          <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-2 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-400">VIP</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <a
                          href={`tel:${customer.phone}`}
                          className="flex items-center gap-1 hover:text-foreground transition-colors"
                        >
                          <Phone className="h-3 w-3 text-primary shrink-0" />
                          <span>{customer.phone}</span>
                        </a>
                        <span className="hidden sm:inline">•</span>
                        <a
                          href={`mailto:${customer.email}`}
                          className="flex items-center gap-1 hover:text-foreground transition-colors truncate max-w-[200px]"
                        >
                          <Mail className="h-3 w-3 text-primary shrink-0" />
                          <span className="truncate">{customer.email}</span>
                        </a>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground truncate">
                        <MapPin className="h-3 w-3 text-muted-foreground/70 shrink-0" />
                        <span className="truncate">{customer.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle Column: Last Booked Service & Date */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between sm:justify-start lg:justify-center gap-2 shrink-0 border-t sm:border-t-0 border-border/40 pt-2 sm:pt-0">
                    <div className="text-left lg:text-right space-y-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Last Service Booked
                      </span>
                      <p className="text-xs font-semibold text-foreground truncate max-w-[240px]">
                        {customer.lastService}
                      </p>
                      <div className="flex items-center lg:justify-end gap-1 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{customer.lastServiceDate}</span>
                      </div>
                    </div>
                  </div>

                  {/* Lifetime Value / Bookings Count & Quick Actions */}
                  <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0 border-t lg:border-t-0 border-border/40 pt-3 lg:pt-0">
                    {/* Stats pill */}
                    <div className="flex items-center gap-2 bg-muted/40 rounded-xl px-3 py-1.5 border border-border/60">
                      <div className="text-center">
                        <span className="text-[10px] font-semibold text-muted-foreground block leading-tight">
                          Orders
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-foreground">
                          {customer.totalBookings}
                        </span>
                      </div>
                      <div className="h-6 w-px bg-border/80" />
                      <div className="text-center">
                        <span className="text-[10px] font-semibold text-muted-foreground block leading-tight">
                          Spend
                        </span>
                        <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                          ${customer.totalSpent}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1.5">
                      {/* Call button */}
                      <Button
                        asChild
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
                        title={`Call ${customer.name}`}
                      >
                        <a href={`tel:${customer.phone}`}>
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                      </Button>

                      <Button
                        asChild
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-xl text-muted-foreground hover:text-primary"
                        title="Open in CRM"
                      >
                        <Link href="/provider/p_crm"><HeartHandshake className="h-3.5 w-3.5" /></Link>
                      </Button>

                      {/* Eye Details button: Opens Modal */}
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setSelectedCustomer(customer)}
                        className="h-8 gap-1.5 text-xs rounded-xl shadow-xs"
                        title="View Customer Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Details</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* Customer Details Modal Dialog */}
      <PCustomerDetails
        isOpen={!!selectedCustomer}
        onClose={() => setSelectedCustomer(null)}
        customer={selectedCustomer}
      />
    </DashboardPage>
  );
}
