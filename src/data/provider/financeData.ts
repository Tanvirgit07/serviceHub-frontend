"use client";

import { useEffect, useMemo, useState } from "react";
import { INITIAL_SERVICES } from "@/data/servicesData";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { REF_DATE, addDays, lastMonths, monthKey, monthLabel, seeded, useLocalStore } from "./shared";

/* ----------------------------------------------------------------------------
 * Provider finance dummy data. One source of truth for Earnings, Transactions,
 * Payouts and the dashboard: ledger = seeded history + live orders + payouts.
 * -------------------------------------------------------------------------- */

export const MIN_PAYOUT = 20;
export const FEE_RATE = 0.1;

export type TxnType = "ORDER_PAYMENT" | "PLATFORM_FEE" | "REFUND" | "PAYOUT" | "ADJUSTMENT";
export type TxnStatus = "COMPLETED" | "PENDING" | "FAILED";

export interface Txn {
  id: string;
  date: string;
  type: TxnType;
  reference: string;
  description: string;
  service?: string;
  amount: number; // signed
  status: TxnStatus;
  balance: number; // running balance (completed + reserved payouts)
}

export type PayoutStatus = "PENDING" | "PROCESSING" | "PAID" | "FAILED";
export interface Payout {
  id: string;
  date: string;
  amount: number;
  methodId: string;
  methodLabel: string;
  status: PayoutStatus;
  reference: string;
  note?: string;
}

export interface PayoutMethod {
  id: string;
  type: "bank" | "bkash" | "nagad";
  label: string;
  detail: string;
  isDefault: boolean;
}

export type PayoutSchedule = "weekly" | "biweekly" | "monthly";

const PAYOUTS_KEY = "servicehub_provider_payouts_v1";
const METHODS_KEY = "servicehub_provider_payout_methods_v1";
const SCHEDULE_KEY = "servicehub_provider_payout_schedule_v1";

export const SEED_METHODS: PayoutMethod[] = [
  { id: "pm-1", type: "bank", label: "Dutch-Bangla Bank", detail: "A/C •••• 4821 · Tanvir Cooling Solutions", isDefault: true },
  { id: "pm-2", type: "bkash", label: "bKash Personal", detail: "+880 1812-345678", isDefault: false },
];

export const SEED_PAYOUTS: Payout[] = [
  { id: "po-1", date: "2026-09-30", amount: 420, methodId: "pm-1", methodLabel: "Dutch-Bangla Bank", status: "PAID", reference: "PO-20260930" },
  { id: "po-2", date: "2026-09-15", amount: 380, methodId: "pm-1", methodLabel: "Dutch-Bangla Bank", status: "PAID", reference: "PO-20260915" },
  { id: "po-3", date: "2026-08-31", amount: 510, methodId: "pm-2", methodLabel: "bKash Personal", status: "PAID", reference: "PO-20260831" },
  { id: "po-4", date: "2026-08-15", amount: 150, methodId: "pm-2", methodLabel: "bKash Personal", status: "FAILED", reference: "PO-20260815", note: "Wallet number could not be verified" },
  { id: "po-5", date: "2026-07-31", amount: 460, methodId: "pm-1", methodLabel: "Dutch-Bangla Bank", status: "PAID", reference: "PO-20260731" },
];

/* ------------------------------ history ----------------------------------- */
interface HistOrder { id: string; ref: string; date: string; service: string; price: number }

function buildHistory(): HistOrder[] {
  const rnd = seeded(20261010);
  const out: HistOrder[] = [];
  for (let i = 0; i < 140; i++) {
    const day = Math.floor(rnd() * 175) + 6; // within ~6 months, not in the last 5 days
    const svc = INITIAL_SERVICES[Math.floor(rnd() * INITIAL_SERVICES.length)];
    out.push({ id: `h-${i}`, ref: `ORD-${80000 + i * 7}`, date: addDays(REF_DATE, -day), service: svc.title, price: svc.price + Math.floor(rnd() * 5) * 5 });
  }
  return out;
}
const HISTORY = buildHistory();

const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildTransactions(orders: OrderItem[], payouts: Payout[]): Txn[] {
  const rows: Omit<Txn, "balance">[] = [];

  HISTORY.forEach((h) => {
    rows.push({ id: `${h.id}-p`, date: h.date, type: "ORDER_PAYMENT", reference: h.ref, description: h.service, service: h.service, amount: h.price, status: "COMPLETED" });
    rows.push({ id: `${h.id}-f`, date: h.date, type: "PLATFORM_FEE", reference: h.ref, description: "Platform commission (10%)", service: h.service, amount: -round2(h.price * FEE_RATE), status: "COMPLETED" });
  });

  orders.forEach((o) => {
    const date = o.status === "COMPLETED" ? o.scheduledDate : o.bookingDate;
    if (o.status === "COMPLETED" || o.paymentStatus === "PAID") {
      rows.push({ id: `${o.id}-p`, date, type: "ORDER_PAYMENT", reference: o.orderNumber, description: o.serviceTitle, service: o.serviceTitle, amount: o.price, status: "COMPLETED" });
      rows.push({ id: `${o.id}-f`, date, type: "PLATFORM_FEE", reference: o.orderNumber, description: "Platform commission (10%)", service: o.serviceTitle, amount: -round2(o.price * FEE_RATE), status: "COMPLETED" });
    } else if (o.status === "CONFIRMED" || o.status === "PENDING") {
      rows.push({ id: `${o.id}-p`, date, type: "ORDER_PAYMENT", reference: o.orderNumber, description: `${o.serviceTitle} (awaiting completion)`, service: o.serviceTitle, amount: o.price, status: "PENDING" });
    } else if (o.status === "CANCELLED" && o.paymentStatus === "REFUNDED") {
      rows.push({ id: `${o.id}-p`, date, type: "ORDER_PAYMENT", reference: o.orderNumber, description: o.serviceTitle, service: o.serviceTitle, amount: o.price, status: "COMPLETED" });
      rows.push({ id: `${o.id}-r`, date: addDays(date, 1), type: "REFUND", reference: o.orderNumber, description: "Customer refund after cancellation", service: o.serviceTitle, amount: -o.price, status: "COMPLETED" });
    }
  });

  payouts.forEach((p) => {
    rows.push({
      id: `${p.id}-t`, date: p.date, type: "PAYOUT", reference: p.reference, description: `Payout to ${p.methodLabel}`, amount: -p.amount,
      status: p.status === "PAID" ? "COMPLETED" : p.status === "FAILED" ? "FAILED" : "PENDING",
    });
  });

  rows.push({ id: "adj-1", date: addDays(REF_DATE, -40), type: "ADJUSTMENT", reference: "ADJ-1021", description: "Promotional commission credit", amount: 15, status: "COMPLETED" });
  rows.push({ id: "adj-2", date: addDays(REF_DATE, -18), type: "ADJUSTMENT", reference: "ADJ-1044", description: "Fee correction", amount: -4, status: "COMPLETED" });

  // running balance: completed items + reserved (pending/completed) payouts; pending order payments excluded
  const asc = [...rows].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  let bal = 0;
  const withBal: Txn[] = asc.map((r) => {
    const counts = r.type === "PAYOUT" ? r.status !== "FAILED" : r.status === "COMPLETED";
    if (counts) bal = round2(bal + r.amount);
    return { ...r, balance: bal };
  });
  return withBal.reverse();
}

export interface Balances { available: number; pending: number; lifetime: number; thisMonth: number }

export function computeBalances(txns: Txn[]): Balances {
  const asc = [...txns].reverse();
  const available = asc.length ? asc[asc.length - 1].balance : 0;
  const pending = round2(txns.filter((t) => t.type === "ORDER_PAYMENT" && t.status === "PENDING").reduce((s, t) => s + t.amount, 0));
  const earn = (t: Txn) => t.status === "COMPLETED" && (t.type === "ORDER_PAYMENT" || t.type === "PLATFORM_FEE" || t.type === "REFUND");
  const lifetime = round2(txns.filter(earn).reduce((s, t) => s + t.amount, 0));
  const mk = monthKey(REF_DATE);
  const thisMonth = round2(txns.filter((t) => earn(t) && monthKey(t.date) === mk).reduce((s, t) => s + t.amount, 0));
  return { available, pending, lifetime, thisMonth };
}

/* -------------------------------- series ---------------------------------- */
const earning = (t: Txn) => t.status === "COMPLETED" && (t.type === "ORDER_PAYMENT" || t.type === "PLATFORM_FEE" || t.type === "REFUND");

export function monthlyEarnings(txns: Txn[], n = 6) {
  return lastMonths(n).map((k) => {
    const rows = txns.filter((t) => monthKey(t.date) === k);
    const gross = round2(rows.filter((t) => t.type === "ORDER_PAYMENT" && t.status === "COMPLETED").reduce((s, t) => s + t.amount, 0));
    const net = round2(rows.filter(earning).reduce((s, t) => s + t.amount, 0));
    return { label: monthLabel(k), gross, net, orders: rows.filter((t) => t.type === "ORDER_PAYMENT" && t.status === "COMPLETED").length };
  });
}

export function dailyEarnings(txns: Txn[], days: number) {
  const out: { label: string; net: number; gross: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(REF_DATE, -i);
    const rows = txns.filter((t) => t.date === d);
    out.push({
      label: days <= 7 ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short" }) : d.slice(5).replace("-", "/"),
      net: round2(rows.filter(earning).reduce((s, t) => s + t.amount, 0)),
      gross: round2(rows.filter((t) => t.type === "ORDER_PAYMENT" && t.status === "COMPLETED").reduce((s, t) => s + t.amount, 0)),
    });
  }
  return out;
}

export function earningsByService(txns: Txn[]) {
  const map = new Map<string, { service: string; gross: number; orders: number }>();
  txns.filter((t) => t.type === "ORDER_PAYMENT" && t.status === "COMPLETED" && t.service).forEach((t) => {
    const cur = map.get(t.service!) ?? { service: t.service!, gross: 0, orders: 0 };
    cur.gross += t.amount; cur.orders += 1;
    map.set(t.service!, cur);
  });
  return Array.from(map.values()).sort((a, b) => b.gross - a.gross);
}

/* --------------------------------- hook ----------------------------------- */
export function useFinance() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [payouts, setPayouts, ready] = useLocalStore<Payout[]>(PAYOUTS_KEY, SEED_PAYOUTS);
  const [methods, setMethods] = useLocalStore<PayoutMethod[]>(METHODS_KEY, SEED_METHODS);
  const [schedule, setSchedule] = useLocalStore<PayoutSchedule>(SCHEDULE_KEY, "weekly");

  useEffect(() => { setOrders(getStoredOrders()); }, []);

  const txns = useMemo(() => buildTransactions(orders, payouts), [orders, payouts]);
  const balances = useMemo(() => computeBalances(txns), [txns]);

  /** Returns an error message, or null on success. */
  const requestPayout = (amount: number, methodId: string): string | null => {
    const method = methods.find((m) => m.id === methodId);
    if (!method) return "Choose a payout method";
    if (!Number.isFinite(amount) || amount <= 0) return "Enter a valid amount";
    if (amount < MIN_PAYOUT) return `Minimum payout is $${MIN_PAYOUT}`;
    if (amount > balances.available) return "Amount exceeds your available balance";
    const id = `po-${Date.now()}`;
    setPayouts((prev) => [
      { id, date: REF_DATE, amount: round2(amount), methodId, methodLabel: method.label, status: "PENDING", reference: `PO-${Date.now().toString().slice(-8)}` },
      ...prev,
    ]);
    return null;
  };

  return { ready, orders, txns, balances, payouts, setPayouts, methods, setMethods, schedule, setSchedule, requestPayout };
}

export const TXN_TYPE_LABEL: Record<TxnType, string> = {
  ORDER_PAYMENT: "Order payment", PLATFORM_FEE: "Platform fee", REFUND: "Refund", PAYOUT: "Payout", ADJUSTMENT: "Adjustment",
};
