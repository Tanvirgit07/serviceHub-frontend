"use client";

/**
 * Provider orders: one UI model + dummy data + hooks shared by the Orders list,
 * Order details and Booking Calendar pages.
 *
 *  - Real backend orders (features/orders) are used when the API returns any.
 *  - Otherwise we show dummy orders: a seeded set stored in localStorage (so status changes
 *    persist) merged with the orders the customer flow created (data/ordersData.ts).
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { getStoredOrders, updateStoredOrderStatus, type OrderItem, type OrderStatus } from "@/data/ordersData";
import { useOrderById, useProviderOrders, useUpdateOrderStatus } from "@/features/orders/hooks/useOrders";
import type { Order as ApiOrder, OrderStatus as ApiStatus } from "@/features/orders/api/orders.api";

export type { OrderStatus };

export interface UiOrder {
  id: string;
  orderNumber: string;
  serviceId: string;
  serviceTitle: string;
  serviceDescription: string;
  serviceImage?: string;
  category?: string;
  price: number;
  platformFee: number;
  totalAmount: number;
  status: OrderStatus;
  bookingDate: string; // yyyy-mm-dd
  scheduledDate?: string; // yyyy-mm-dd
  scheduledTimeSlot?: string;
  paymentMethod?: string;
  paymentStatus?: "PAID" | "PENDING" | "REFUNDED";
  customer: { name: string; email?: string; phone?: string; address?: string; notes?: string };
}

const img = (id: string) => `https://images.unsplash.com/${id}?q=80&w=600&auto=format&fit=crop`;
const KEY = "servicehub_provider_orders_demo_v1";

const SEED: UiOrder[] = [
  { id: "demo-ord-1", orderNumber: "ORD-20411", serviceId: "demo-svc-1", serviceTitle: "AC Master Servicing & Gas Refill", serviceDescription: "Complete AC cooling inspection, jet chemical cleaning, filter wash, pressure test and refrigerant top-up.", serviceImage: img("photo-1621905251189-08b45d6a269e"), category: "Appliances", price: 45, platformFee: 5, totalAmount: 50, status: "PENDING", bookingDate: "2026-11-24", scheduledDate: "2026-11-28", scheduledTimeSlot: "10:00 AM - 12:00 PM", paymentMethod: "Cash on service", paymentStatus: "PENDING", customer: { name: "Nusrat Jahan", email: "nusrat.jahan@example.com", phone: "+880 1711-908877", address: "Flat 5B, Road 7, Block C, Banani, Dhaka", notes: "Two split ACs in the bedroom and living room." } },
  { id: "demo-ord-2", orderNumber: "ORD-20398", serviceId: "demo-svc-2", serviceTitle: "Deep Home Cleaning (up to 3 rooms)", serviceDescription: "Top-to-bottom cleaning of floors, kitchen, bathrooms and windows with professional equipment.", serviceImage: img("photo-1581578731548-c64695cc6952"), category: "Cleaning", price: 85, platformFee: 5, totalAmount: 90, status: "CONFIRMED", bookingDate: "2026-11-22", scheduledDate: "2026-11-27", scheduledTimeSlot: "09:00 AM - 01:00 PM", paymentMethod: "bKash", paymentStatus: "PAID", customer: { name: "Rafiq Hasan", email: "rafiq.hasan@example.com", phone: "+880 1811-223344", address: "House 18, Road 3, Uttara Sector 4, Dhaka", notes: "Please bring your own vacuum cleaner." } },
  { id: "demo-ord-3", orderNumber: "ORD-20377", serviceId: "demo-svc-3", serviceTitle: "Leak Detection & Pipe Repair", serviceDescription: "Pressure testing to find hidden leaks, then repair or replacement of damaged pipes with a 30-day warranty.", serviceImage: img("photo-1585704032915-c3400ca199e7"), category: "Plumbing", price: 38, platformFee: 5, totalAmount: 43, status: "CONFIRMED", bookingDate: "2026-11-21", scheduledDate: "2026-11-26", scheduledTimeSlot: "03:00 PM - 05:00 PM", paymentMethod: "Credit / debit card", paymentStatus: "PAID", customer: { name: "Farhana Akter", email: "farhana.akter@example.com", phone: "+880 1911-556677", address: "Apartment 9A, Dhanmondi 27, Dhaka", notes: "Water stain on the bathroom ceiling of the flat below." } },
  { id: "demo-ord-4", orderNumber: "ORD-20352", serviceId: "demo-svc-5", serviceTitle: "Interior Wall Painting (per room)", serviceDescription: "Surface preparation, putty, primer and two coats of premium paint with clean-up included.", serviceImage: img("photo-1562259949-e8e7689d7828"), category: "Painting", price: 120, platformFee: 5, totalAmount: 125, status: "PENDING", bookingDate: "2026-11-25", scheduledDate: "2026-12-02", scheduledTimeSlot: "08:00 AM - 05:00 PM", paymentMethod: "Cash on service", paymentStatus: "PENDING", customer: { name: "Shamim Reza", email: "shamim.reza@example.com", phone: "+880 1611-889900", address: "House 77, Gulshan 2, Dhaka", notes: "Pale blue for the master bedroom, colour code on WhatsApp." } },
  { id: "demo-ord-5", orderNumber: "ORD-20318", serviceId: "demo-svc-6", serviceTitle: "Refrigerator Repair & Diagnostics", serviceDescription: "Cooling issues, compressor checks, door-seal replacement and thermostat repair for all major brands.", serviceImage: img("photo-1584568694244-14fbdf83bd30"), category: "Appliances", price: 28, platformFee: 5, totalAmount: 33, status: "COMPLETED", bookingDate: "2026-11-14", scheduledDate: "2026-11-18", scheduledTimeSlot: "11:00 AM - 01:00 PM", paymentMethod: "Nagad", paymentStatus: "PAID", customer: { name: "Tasnim Mahmud", email: "tasnim.mahmud@example.com", phone: "+880 1511-445566", address: "Mohammadpur, Ring Road, Dhaka" } },
  { id: "demo-ord-6", orderNumber: "ORD-20291", serviceId: "demo-svc-2", serviceTitle: "Deep Home Cleaning (up to 3 rooms)", serviceDescription: "Top-to-bottom cleaning of floors, kitchen, bathrooms and windows with professional equipment.", serviceImage: img("photo-1581578731548-c64695cc6952"), category: "Cleaning", price: 85, platformFee: 5, totalAmount: 90, status: "COMPLETED", bookingDate: "2026-11-08", scheduledDate: "2026-11-12", scheduledTimeSlot: "09:00 AM - 01:00 PM", paymentMethod: "bKash", paymentStatus: "PAID", customer: { name: "Imran Hossain", email: "imran.hossain@example.com", phone: "+880 1711-102030", address: "Bashundhara R/A, Block D, Dhaka" } },
  { id: "demo-ord-7", orderNumber: "ORD-20266", serviceId: "demo-svc-4", serviceTitle: "Electrical Wiring Safety Check", serviceDescription: "Full inspection of sockets, switchboards and circuit breakers with a written safety report.", serviceImage: img("photo-1621905252507-b35492cc74b4"), category: "Electrical", price: 30, platformFee: 5, totalAmount: 35, status: "CANCELLED", bookingDate: "2026-11-05", scheduledDate: "2026-11-09", scheduledTimeSlot: "02:00 PM - 03:30 PM", paymentMethod: "Credit / debit card", paymentStatus: "REFUNDED", customer: { name: "Sabrina Islam", email: "sabrina.islam@example.com", phone: "+880 1811-778899", address: "Mirpur DOHS, Dhaka", notes: "Cancelled — customer travelling." } },
  { id: "demo-ord-8", orderNumber: "ORD-20430", serviceId: "demo-svc-8", serviceTitle: "Bathroom Fittings Installation", serviceDescription: "Fitting of taps, showers, commodes and basins with leak testing after installation.", serviceImage: img("photo-1584622650111-993a426fbf0a"), category: "Plumbing", price: 48, platformFee: 5, totalAmount: 53, status: "PENDING", bookingDate: "2026-11-26", scheduledDate: "2026-11-30", scheduledTimeSlot: "10:00 AM - 01:00 PM", paymentMethod: "Cash on service", paymentStatus: "PENDING", customer: { name: "Kamrul Hasan", email: "kamrul.hasan@example.com", phone: "+880 1911-334455", address: "Wari, Old Dhaka", notes: "New bathroom — fittings are already purchased." } },
];

/* ------------------------------ mappers ---------------------------------- */

const isoDay = (v: string) => (v ? v.slice(0, 10) : "");

export function fromLocalOrder(o: OrderItem): UiOrder {
  return {
    id: o.id, orderNumber: o.orderNumber, serviceId: o.serviceId, serviceTitle: o.serviceTitle,
    serviceDescription: `${o.category} service booked through the ServiceHub marketplace.`, serviceImage: o.serviceImage, category: o.category,
    price: o.price, platformFee: o.platformFee, totalAmount: o.totalAmount, status: o.status, bookingDate: o.bookingDate,
    scheduledDate: o.scheduledDate, scheduledTimeSlot: o.scheduledTimeSlot, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus,
    customer: { name: o.customer.name, phone: o.customer.phone, address: o.customer.address, notes: o.customer.notes },
  };
}

export function fromApiOrder(o: ApiOrder): UiOrder {
  const price = Number(o.service?.price || 0);
  const status: OrderStatus = o.status === "IN_PROGRESS" ? "CONFIRMED" : (o.status as OrderStatus);
  return {
    id: o.id, orderNumber: `ORD-${o.id.slice(0, 8).toUpperCase()}`, serviceId: o.serviceId,
    serviceTitle: o.service?.title || "Service", serviceDescription: o.service?.description || "",
    price, platformFee: 0, totalAmount: price, status, bookingDate: isoDay(o.createdAt),
    customer: { name: o.customer?.name || "Customer", email: o.customer?.email },
  };
}

/* ------------------------------- storage --------------------------------- */

const isBrowser = () => typeof window !== "undefined";
export const isDemoOrderId = (id: string) => id.startsWith("demo-ord-") || id.startsWith("ord-");

function readSeed(): UiOrder[] {
  if (!isBrowser()) return SEED;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as UiOrder[];
    localStorage.setItem(KEY, JSON.stringify(SEED));
  } catch { /* ignore */ }
  return SEED;
}

/** All dummy orders for this provider, newest booking first. */
export function loadDemoOrders(): UiOrder[] {
  const fromCustomers = getStoredOrders().filter((o) => o.provider?.id === "pro-1").map(fromLocalOrder);
  return [...readSeed(), ...fromCustomers].sort((a, b) => b.bookingDate.localeCompare(a.bookingDate) || b.orderNumber.localeCompare(a.orderNumber));
}

export function setDemoOrderStatus(id: string, status: OrderStatus): void {
  if (id.startsWith("ord-")) { updateStoredOrderStatus(id, status); return; }
  if (!isBrowser()) return;
  const list = readSeed().map((o) => (o.id === id ? { ...o, status } : o));
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export const STATUS_TOAST: Record<OrderStatus, string> = {
  PENDING: "Set to pending",
  CONFIRMED: "Booking confirmed",
  COMPLETED: "Marked as completed",
  CANCELLED: "Booking cancelled",
};

/* -------------------------------- hooks ---------------------------------- */

/** Shared status updater: dummy orders update locally, real ones go through the API. */
export function useOrderStatusUpdater(onLocalChange?: () => void) {
  const { updateOrderStatus, isPending } = useUpdateOrderStatus();
  const setStatus = useCallback(
    (id: string, status: OrderStatus, onSuccess?: () => void) => {
      if (isDemoOrderId(id)) {
        setDemoOrderStatus(id, status);
        toast.success(STATUS_TOAST[status]);
        onLocalChange?.();
        onSuccess?.();
      } else {
        updateOrderStatus({ id, payload: { status: status as ApiStatus } }, { onSuccess: () => onSuccess?.() });
      }
    },
    [updateOrderStatus, onLocalChange]
  );
  return { setStatus, isPending };
}

/** Orders list: real backend orders when present, otherwise dummy data. */
export function useProviderOrdersData() {
  const api = useProviderOrders();
  const [demo, setDemo] = useState<UiOrder[]>([]);
  const [ready, setReady] = useState(false);
  const refresh = useCallback(() => setDemo(loadDemoOrders()), []);

  useEffect(() => { refresh(); setReady(true); }, [refresh]);

  const apiOrders = Array.isArray(api.data) ? api.data.map(fromApiOrder) : [];
  const orders = apiOrders.length ? apiOrders : demo;
  const { setStatus, isPending } = useOrderStatusUpdater(refresh);

  return { orders, isLoading: !ready, setStatus, isPending, refresh };
}

/** Single order for the details page. */
export function useOrderData(id: string) {
  const demoId = isDemoOrderId(id);
  const api = useOrderById(demoId ? "" : id);
  const [demo, setDemo] = useState<UiOrder | null | undefined>(undefined);
  const refresh = useCallback(() => setDemo(loadDemoOrders().find((o) => o.id === id) ?? null), [id]);

  useEffect(() => { if (demoId) refresh(); }, [demoId, refresh]);

  const { setStatus, isPending } = useOrderStatusUpdater(refresh);

  if (demoId) return { order: demo ?? null, isLoading: demo === undefined, setStatus, isPending };
  return { order: api.data ? fromApiOrder(api.data) : null, isLoading: api.isLoading, setStatus, isPending };
}
