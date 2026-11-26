/**
 * Dummy data for the provider "My Services" pages.
 * Same shape as the backend `Service` type (+ a few display extras), kept in localStorage so
 * toggle / edit / delete work like the real thing. Services created through the "Add service"
 * form (saved in servicesData.ts) are merged in automatically.
 */
import type { Service as ApiService } from "@/features/services/api/services.api";
import { getStoredServices, updateStoredService, deleteStoredService } from "@/data/servicesData";

export interface DemoService extends ApiService {
  category?: string;
  imageUrl?: string;
  duration?: string;
  bookings?: number;
  rating?: number;
}

const img = (id: string) => `https://images.unsplash.com/${id}?q=80&w=600&auto=format&fit=crop`;
const KEY = "servicehub_provider_services_demo_v1";
const P = "pro-1";

const SEED: DemoService[] = [
  { id: "demo-svc-1", title: "AC Master Servicing & Gas Refill", category: "Appliances", duration: "60–90 mins", bookings: 214, rating: 4.9, price: 45, availability: true, providerId: P, createAt: "2026-09-02T09:00:00Z", updatedAt: "2026-11-10T09:00:00Z", imageUrl: img("photo-1621905251189-08b45d6a269e"), description: "Complete AC cooling inspection, jet chemical cleaning, filter wash, pressure test and refrigerant top-up for better efficiency." },
  { id: "demo-svc-2", title: "Deep Home Cleaning (up to 3 rooms)", category: "Cleaning", duration: "3–4 hrs", bookings: 168, rating: 4.8, price: 85, availability: true, providerId: P, createAt: "2026-09-14T09:00:00Z", updatedAt: "2026-11-08T09:00:00Z", imageUrl: img("photo-1581578731548-c64695cc6952"), description: "Top-to-bottom cleaning of floors, kitchen, bathrooms and windows using professional equipment and safe products." },
  { id: "demo-svc-3", title: "Leak Detection & Pipe Repair", category: "Plumbing", duration: "1–2 hrs", bookings: 97, rating: 4.7, price: 38, availability: true, providerId: P, createAt: "2026-09-28T09:00:00Z", updatedAt: "2026-11-02T09:00:00Z", imageUrl: img("photo-1585704032915-c3400ca199e7"), description: "Pressure testing to find hidden leaks, then repair or replacement of damaged pipes and fittings with 30-day warranty." },
  { id: "demo-svc-4", title: "Electrical Wiring Safety Check", category: "Electrical", duration: "1 hr", bookings: 72, rating: 4.9, price: 30, availability: false, providerId: P, createAt: "2026-10-05T09:00:00Z", updatedAt: "2026-10-30T09:00:00Z", imageUrl: img("photo-1621905252507-b35492cc74b4"), description: "Full inspection of sockets, switchboards and circuit breakers with a written safety report and fix recommendations." },
  { id: "demo-svc-5", title: "Interior Wall Painting (per room)", category: "Painting", duration: "1–2 days", bookings: 41, rating: 4.6, price: 120, availability: true, providerId: P, createAt: "2026-10-12T09:00:00Z", updatedAt: "2026-10-28T09:00:00Z", imageUrl: img("photo-1562259949-e8e7689d7828"), description: "Surface preparation, putty, primer and two coats of premium paint with clean-up included." },
  { id: "demo-svc-6", title: "Refrigerator Repair & Diagnostics", category: "Appliances", duration: "1–2 hrs", bookings: 58, rating: 4.7, price: 28, availability: true, providerId: P, createAt: "2026-10-20T09:00:00Z", updatedAt: "2026-11-01T09:00:00Z", imageUrl: img("photo-1584568694244-14fbdf83bd30"), description: "Cooling issues, compressor checks, door-seal replacement and thermostat repair for all major brands." },
  { id: "demo-svc-7", title: "Sofa & Carpet Steam Cleaning", category: "Cleaning", duration: "2 hrs", bookings: 33, rating: 4.8, price: 55, availability: false, providerId: P, createAt: "2026-11-02T09:00:00Z", updatedAt: "2026-11-15T09:00:00Z", imageUrl: img("photo-1558317374-067fb5f30001"), description: "Hot-water extraction that removes deep dirt, allergens and odours from sofas, rugs and carpets." },
  { id: "demo-svc-8", title: "Bathroom Fittings Installation", category: "Plumbing", duration: "2–3 hrs", bookings: 19, rating: 4.5, price: 48, availability: true, providerId: P, createAt: "2026-11-12T09:00:00Z", updatedAt: "2026-11-18T09:00:00Z", imageUrl: img("photo-1584622650111-993a426fbf0a"), description: "Fitting of taps, showers, commodes and basins with leak testing after installation." },
];

const isBrowser = () => typeof window !== "undefined";

function readSeed(): DemoService[] {
  if (!isBrowser()) return SEED;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoService[];
    localStorage.setItem(KEY, JSON.stringify(SEED));
  } catch { /* ignore */ }
  return SEED;
}
function writeSeed(list: DemoService[]) {
  if (isBrowser()) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ } }
}

/** Services the provider created through the Add Service form. */
function createdByForm(): DemoService[] {
  return getStoredServices()
    .filter((s) => s.provider?.id === "pro-current")
    .map((s) => ({
      id: s.id, title: s.title, description: s.description, price: s.price, availability: s.availability,
      providerId: s.provider.id, createAt: s.createdAt, updatedAt: s.createdAt,
      category: s.category, imageUrl: s.imageUrl, duration: s.duration, bookings: 0, rating: s.rating,
    }));
}

export const isDemoId = (id: string) => id.startsWith("demo-") || id.startsWith("service-");

export function demoList(): DemoService[] { return [...createdByForm(), ...readSeed()]; }
export function demoGet(id: string): DemoService | undefined { return demoList().find((s) => s.id === id); }

export function demoUpdate(id: string, patch: Partial<DemoService>): DemoService {
  if (id.startsWith("service-")) {
    const { title, description, price, availability } = patch;
    updateStoredService(id, { ...(title !== undefined && { title }), ...(description !== undefined && { description }), ...(price !== undefined && { price }), ...(availability !== undefined && { availability }) });
    return demoGet(id)!;
  }
  const list = readSeed().map((s) => (s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s));
  writeSeed(list);
  return list.find((s) => s.id === id)!;
}

export function demoDelete(id: string): void {
  if (id.startsWith("service-")) { deleteStoredService(id); return; }
  writeSeed(readSeed().filter((s) => s.id !== id));
}
