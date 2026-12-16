/**
 * Dummy data for the customer-facing flow (public website, booking flow,
 * customer dashboard). Everything here is mock data — swap with API calls later.
 * Services and orders themselves live in servicesData.ts / ordersData.ts.
 */
import { INITIAL_SERVICES, getStoredServices, type Service } from "./servicesData";
import { formatMoney } from "@/lib/currency";

/* -------------------------------------------------------------------------- */
/* Customer                                                                    */
/* -------------------------------------------------------------------------- */

export const CURRENT_CUSTOMER = {
  id: "cus-1",
  name: "Tanvir Ahmed",
  email: "tanvir.ahmed@example.com",
  phone: "+880 1712-345678",
  avatar: "https://i.pravatar.cc/150?img=68",
  memberSince: "2025-03-12",
  city: "Dhaka",
  bio: "Homeowner in Banani. I book trusted pros for repairs and cleaning.",
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

export const PLATFORM_FEE = 5;

export function formatCurrency(amount: number): string {
  return formatMoney(amount, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDate(iso: string, opts?: Intl.DateTimeFormatOptions): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", opts ?? { day: "numeric", month: "short", year: "numeric" });
}

export function getInitials(name?: string | null): string {
  if (!name) return "U";
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/** Safe localStorage JSON read/write (SSR + private-mode safe). */
export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                  */
/* -------------------------------------------------------------------------- */

export type CategoryIconKey =
  | "appliances"
  | "cleaning"
  | "plumbing"
  | "electrical"
  | "painting";

export interface CategoryInfo {
  slug: string;
  /** Must match Service.category */
  name: string;
  description: string;
  icon: CategoryIconKey;
  image: string;
  subcategories: string[];
}

export const CATEGORY_INFO: CategoryInfo[] = [
  {
    slug: "appliances",
    name: "Appliances",
    description: "AC, refrigerator and home appliance servicing by certified technicians.",
    icon: "appliances",
    image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=800&auto=format&fit=crop",
    subcategories: ["AC Repair", "Refrigerator", "Washing Machine", "Water Heater"],
  },
  {
    slug: "cleaning",
    name: "Cleaning",
    description: "Deep cleaning, sofa and carpet shampooing and bathroom sanitization.",
    icon: "cleaning",
    image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop",
    subcategories: ["Home Deep Clean", "Sofa & Carpet", "Bathroom", "Kitchen"],
  },
  {
    slug: "plumbing",
    name: "Plumbing",
    description: "Leak fixes, drain unclogging, faucet and fitting installations.",
    icon: "plumbing",
    image: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=800&auto=format&fit=crop",
    subcategories: ["Pipe Leak", "Drain Cleaning", "Faucet Repair", "Fittings"],
  },
  {
    slug: "electrical",
    name: "Electrical",
    description: "Wiring, switchboard, lighting and circuit safety repair.",
    icon: "electrical",
    image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=800&auto=format&fit=crop",
    subcategories: ["Wiring", "Switchboard", "Lighting", "Fan Installation"],
  },
  {
    slug: "painting",
    name: "Painting",
    description: "Interior wall painting, touch-ups and finishing work.",
    icon: "painting",
    image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?q=80&w=800&auto=format&fit=crop",
    subcategories: ["Interior", "Touch-up", "Waterproofing", "Wall Putty"],
  },
];

export function getCategoryCount(name: string, services: Service[] = INITIAL_SERVICES): number {
  return services.filter((s) => s.category === name).length;
}

/* -------------------------------------------------------------------------- */
/* Providers                                                                   */
/* -------------------------------------------------------------------------- */

export interface ProviderInfo {
  id: string;
  name: string;
  avatar: string;
  cover: string;
  tagline: string;
  bio: string;
  verified: boolean;
  yearsExperience: number;
  location: string;
  serviceAreas: string[];
  responseTime: string;
  hours: { day: string; time: string }[];
  phone: string;
  email: string;
  gallery: string[];
  rating: number;
  jobsCompleted: number;
}

const DEFAULT_HOURS = [
  { day: "Sat – Wed", time: "9:00 AM – 8:00 PM" },
  { day: "Thursday", time: "9:00 AM – 5:00 PM" },
  { day: "Friday", time: "Closed" },
];

const COVER_A = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1600&auto=format&fit=crop";
const COVER_B = "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1600&auto=format&fit=crop";

export const PROVIDERS: ProviderInfo[] = [
  {
    id: "pro-1",
    name: "Tanvir Cooling Solutions",
    avatar: "https://i.pravatar.cc/150?img=11",
    cover: COVER_B,
    tagline: "AC & refrigeration experts since 2017",
    bio: "A team of certified HVAC technicians serving Dhaka homes and offices. We specialise in AC servicing, gas refilling and refrigerator diagnostics with a 30-day post-service warranty.",
    verified: true,
    yearsExperience: 8,
    location: "Banani, Dhaka",
    serviceAreas: ["Banani", "Gulshan", "Baridhara", "Uttara"],
    responseTime: "Replies within 1 hour",
    hours: DEFAULT_HOURS,
    phone: "+880 1812-345678",
    email: "tanvir.cooling@servicehub.com",
    gallery: [COVER_B, COVER_A],
    rating: 4.9,
    jobsCompleted: 580,
  },
  {
    id: "pro-2",
    name: "Sparkle Cleaners Ltd.",
    avatar: "https://i.pravatar.cc/150?img=32",
    cover: COVER_A,
    tagline: "Hospital-grade home deep cleaning",
    bio: "Background-verified cleaning teams using industrial machines and eco-friendly disinfectants. From full-home deep cleans to sofa shampooing and bathroom descaling.",
    verified: true,
    yearsExperience: 6,
    location: "Dhanmondi, Dhaka",
    serviceAreas: ["Dhanmondi", "Mohammadpur", "Banani", "Mirpur"],
    responseTime: "Replies within 2 hours",
    hours: DEFAULT_HOURS,
    phone: "+880 1711-987654",
    email: "support@sparkleclean.com",
    gallery: [COVER_A, COVER_B],
    rating: 4.8,
    jobsCompleted: 890,
  },
  {
    id: "pro-3",
    name: "Dhaka Plumbing Care",
    avatar: "https://i.pravatar.cc/150?img=60",
    cover: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=1600&auto=format&fit=crop",
    tagline: "Fast-response emergency plumbing",
    bio: "Licensed plumbers available for same-day emergency calls. Leak detection, drain clearing, faucet repair and complete bathroom fittings.",
    verified: true,
    yearsExperience: 10,
    location: "Gulshan, Dhaka",
    serviceAreas: ["Gulshan", "Banani", "Badda", "Bashundhara"],
    responseTime: "Replies within 30 minutes",
    hours: DEFAULT_HOURS,
    phone: "+880 1913-445566",
    email: "info@dhakaplumbing.com",
    gallery: [COVER_A],
    rating: 4.9,
    jobsCompleted: 1120,
  },
  {
    id: "pro-4",
    name: "VoltMaster Electricians",
    avatar: "https://i.pravatar.cc/150?img=12",
    cover: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1600&auto=format&fit=crop",
    tagline: "Safe wiring & switchboard repair",
    bio: "Certified electricians focused on safety. Wiring, switchboards, lighting and circuit diagnostics with transparent upfront pricing.",
    verified: true,
    yearsExperience: 12,
    location: "Mirpur, Dhaka",
    serviceAreas: ["Mirpur", "Uttara", "Mohakhali", "Banani"],
    responseTime: "Replies within 1 hour",
    hours: DEFAULT_HOURS,
    phone: "+880 1612-889900",
    email: "contact@voltmaster.com",
    gallery: [COVER_B],
    rating: 4.8,
    jobsCompleted: 760,
  },
  {
    id: "pro-5",
    name: "ColorCraft Painters",
    avatar: "https://i.pravatar.cc/150?img=47",
    cover: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?q=80&w=1600&auto=format&fit=crop",
    tagline: "Clean finish, zero mess painting",
    bio: "Interior painting crews that protect your furniture and leave walls spotless. Premium paints, putty work and touch-ups.",
    verified: false,
    yearsExperience: 4,
    location: "Uttara, Dhaka",
    serviceAreas: ["Uttara", "Banani", "Gulshan"],
    responseTime: "Replies within 3 hours",
    hours: DEFAULT_HOURS,
    phone: "+880 1511-221133",
    email: "hello@colorcraft.com",
    gallery: [COVER_A, COVER_B],
    rating: 4.7,
    jobsCompleted: 310,
  },
];

export function getProviderById(id: string): ProviderInfo | undefined {
  return PROVIDERS.find((p) => p.id === id);
}

export function getServicesByProvider(providerId: string): Service[] {
  return getStoredServices().filter((s) => s.provider.id === providerId);
}

/* -------------------------------------------------------------------------- */
/* Reviews (public)                                                            */
/* -------------------------------------------------------------------------- */

export interface Review {
  id: string;
  serviceId: string;
  providerId: string;
  author: string;
  avatar: string;
  rating: number;
  comment: string;
  date: string;
}

export const REVIEWS: Review[] = [
  { id: "r1", serviceId: "ac-servicing-master", providerId: "pro-1", author: "Sarah K.", avatar: "https://i.pravatar.cc/150?img=5", rating: 5, comment: "Technician arrived on time, explained everything and my AC is cooling like new. Highly recommended.", date: "2026-09-18" },
  { id: "r2", serviceId: "ac-servicing-master", providerId: "pro-1", author: "Rafiq H.", avatar: "https://i.pravatar.cc/150?img=15", rating: 5, comment: "Very professional. Gas refill was done properly and the price was exactly as quoted.", date: "2026-08-30" },
  { id: "r3", serviceId: "ac-servicing-master", providerId: "pro-1", author: "Nadia I.", avatar: "https://i.pravatar.cc/150?img=44", rating: 4, comment: "Good service, slightly late but informed me in advance.", date: "2026-08-02" },
  { id: "r4", serviceId: "full-home-deep-cleaning", providerId: "pro-2", author: "Mahmud A.", avatar: "https://i.pravatar.cc/150?img=53", rating: 5, comment: "The team of three finished my 3-bedroom flat in 4 hours. Spotless kitchen and bathrooms!", date: "2026-09-25" },
  { id: "r5", serviceId: "full-home-deep-cleaning", providerId: "pro-2", author: "Tania R.", avatar: "https://i.pravatar.cc/150?img=26", rating: 5, comment: "Best cleaning service I have used. They even cleaned the balcony grills.", date: "2026-09-02" },
  { id: "r6", serviceId: "plumbing-pipe-leak-fix", providerId: "pro-3", author: "Imran S.", avatar: "https://i.pravatar.cc/150?img=33", rating: 5, comment: "Same-day visit for a leaking pipe. Fixed in 40 minutes.", date: "2026-10-01" },
  { id: "r7", serviceId: "electrical-wiring-switchboard", providerId: "pro-4", author: "Farhana B.", avatar: "https://i.pravatar.cc/150?img=20", rating: 5, comment: "Safe, tidy work. Replaced the old switchboard and tested every circuit.", date: "2026-09-12" },
  { id: "r8", serviceId: "interior-wall-painting", providerId: "pro-5", author: "Jamal U.", avatar: "https://i.pravatar.cc/150?img=59", rating: 4, comment: "Nice finish and no mess. Took one day longer than planned.", date: "2026-08-20" },
];

export function getReviewsForService(serviceId: string): Review[] {
  const found = REVIEWS.filter((r) => r.serviceId === serviceId);
  return found.length ? found : REVIEWS.slice(0, 3).map((r) => ({ ...r, id: `${r.id}-${serviceId}`, serviceId }));
}

export function getReviewsForProvider(providerId: string): Review[] {
  return REVIEWS.filter((r) => r.providerId === providerId);
}

export const TESTIMONIALS = REVIEWS.filter((r) => r.rating === 5).slice(0, 4);

/* -------------------------------------------------------------------------- */
/* FAQ                                                                         */
/* -------------------------------------------------------------------------- */

export interface FaqItem {
  id: string;
  category: "Account" | "Booking" | "Payment" | "Cancellation";
  question: string;
  answer: string;
}

export const FAQS: FaqItem[] = [
  { id: "f1", category: "Booking", question: "How do I book a service?", answer: "Search or browse a category, open a service, choose your date, time and address, then submit your booking request. The provider will confirm shortly." },
  { id: "f2", category: "Booking", question: "Is my booking confirmed immediately?", answer: "No. Submitting a request means the provider has been notified. Your booking is confirmed once the provider accepts it — you will get a notification." },
  { id: "f3", category: "Booking", question: "Can I reschedule a booking?", answer: "Yes. Open the booking from your dashboard and request a new date or time. The provider must approve the change." },
  { id: "f4", category: "Payment", question: "Which payment methods are accepted?", answer: "You can pay by credit/debit card, mobile wallets (bKash, Nagad) or choose cash on service where the provider allows it." },
  { id: "f5", category: "Payment", question: "When am I charged?", answer: "Payment is collected after the provider accepts your request. You will see a full price breakdown before you pay." },
  { id: "f6", category: "Payment", question: "How do refunds work?", answer: "Eligible refunds are returned to your original payment method within 3–5 business days after cancellation is approved." },
  { id: "f7", category: "Cancellation", question: "What is the cancellation policy?", answer: "Free cancellation up to 24 hours before the scheduled time. Later cancellations may incur a small fee depending on the provider policy." },
  { id: "f8", category: "Account", question: "How do I change my password?", answer: "Go to Account Settings → Security and choose Change Password. You will be asked for your current password." },
  { id: "f9", category: "Account", question: "Can I be both a customer and a provider?", answer: "Yes. One account can book services and also offer them — use the Become a Provider option from your account menu." },
];

/* -------------------------------------------------------------------------- */
/* Booking                                                                     */
/* -------------------------------------------------------------------------- */

export const TIME_SLOTS = [
  "08:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "12:00 PM - 02:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
  "06:00 PM - 08:00 PM",
];

export const PAYMENT_METHODS = [
  { id: "card", label: "Credit / Debit Card", hint: "Visa, Mastercard, Amex" },
  { id: "bkash", label: "bKash", hint: "Mobile wallet" },
  { id: "nagad", label: "Nagad", hint: "Mobile wallet" },
  { id: "cash", label: "Cash on Service", hint: "Pay the provider after completion" },
] as const;

export const COUPONS: Record<string, number> = { WELCOME10: 0.1, HUB5: 0.05 };

export interface BookingDraft {
  serviceId: string;
  date: string;
  timeSlot: string;
  addressId: string;
  /** used when addressId === "new" */
  customAddress: string;
  requirements: string;
  notes: string;
  attachments: string[];
  name: string;
  phone: string;
  email: string;
  coupon: string;
  termsAccepted: boolean;
  /** set after review → confirmation */
  orderNumber?: string;
  paymentMethod?: string;
  /** live mode: ISO start of the chosen slot (what POST /orders sends as scheduledAt) */
  slotStart?: string;
  /** live mode: message shown on the booking form (e.g. the slot was just taken) */
  slotNotice?: string;
}

export function emptyDraft(serviceId = ""): BookingDraft {
  return {
    serviceId,
    date: "",
    timeSlot: "",
    addressId: "addr-1",
    customAddress: "",
    requirements: "",
    notes: "",
    attachments: [],
    name: CURRENT_CUSTOMER.name,
    phone: CURRENT_CUSTOMER.phone,
    email: CURRENT_CUSTOMER.email,
    coupon: "",
    termsAccepted: false,
  };
}

export function calcPricing(service: Service | undefined, coupon = "") {
  const base = service?.price ?? 0;
  const rate = COUPONS[coupon.trim().toUpperCase()] ?? 0;
  const discount = Math.round(base * rate * 100) / 100;
  const total = base + PLATFORM_FEE - discount;
  return { base, platformFee: PLATFORM_FEE, discount, total };
}

/* -------------------------------------------------------------------------- */
/* Addresses                                                                   */
/* -------------------------------------------------------------------------- */

export interface Address {
  id: string;
  label: "Home" | "Office" | "Other";
  recipient: string;
  phone: string;
  line: string;
  city: string;
  isDefault: boolean;
}

export const INITIAL_ADDRESSES: Address[] = [
  { id: "addr-1", label: "Home", recipient: "Tanvir Ahmed", phone: "+880 1712-345678", line: "House 42, Road 11, Block D, Banani", city: "Dhaka", isDefault: true },
  { id: "addr-2", label: "Office", recipient: "Tanvir Ahmed", phone: "+880 1712-345678", line: "Level 7, Navana Tower, Gulshan Avenue", city: "Dhaka", isDefault: false },
  { id: "addr-3", label: "Other", recipient: "Rahima Ahmed", phone: "+880 1811-765432", line: "Flat 5B, Green Road, Dhanmondi", city: "Dhaka", isDefault: false },
];

const ADDRESS_KEY = "servicehub_customer_addresses_v1";
export const getStoredAddresses = () => readStorage<Address[]>(ADDRESS_KEY, INITIAL_ADDRESSES);
export const saveStoredAddresses = (a: Address[]) => writeStorage(ADDRESS_KEY, a);

/* -------------------------------------------------------------------------- */
/* Favorites                                                                   */
/* -------------------------------------------------------------------------- */

const FAV_KEY = "servicehub_customer_favorites_v1";
const DEFAULT_FAVORITES = ["ac-servicing-master", "full-home-deep-cleaning", "plumbing-pipe-leak-fix"];

export const getFavoriteIds = () => readStorage<string[]>(FAV_KEY, DEFAULT_FAVORITES);

export function toggleFavoriteId(id: string): string[] {
  const current = getFavoriteIds();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  writeStorage(FAV_KEY, next);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Messages                                                                    */
/* -------------------------------------------------------------------------- */

export interface ChatMessage {
  id: string;
  from: "customer" | "provider";
  text: string;
  time: string;
}

export interface MessageThread {
  id: string;
  providerId: string;
  orderNumber?: string;
  serviceTitle: string;
  unread: number;
  messages: ChatMessage[];
}

export const INITIAL_THREADS: MessageThread[] = [
  {
    id: "th-1", providerId: "pro-1", orderNumber: "ORD-98421", serviceTitle: "AC Master Servicing & Gas Refill", unread: 2,
    messages: [
      { id: "m1", from: "customer", text: "Hi! Can your technician bring a ladder? The outdoor unit is on the 3rd floor balcony.", time: "Oct 3, 10:12 AM" },
      { id: "m2", from: "provider", text: "Hello Tanvir, yes — our team carries a ladder and safety harness.", time: "Oct 3, 10:20 AM" },
      { id: "m3", from: "provider", text: "We will arrive between 10 AM and 12 PM on Oct 6.", time: "Oct 3, 10:21 AM" },
      { id: "m4", from: "provider", text: "Please keep the AC remote handy for testing 👍", time: "Oct 5, 6:02 PM" },
    ],
  },
  {
    id: "th-2", providerId: "pro-2", orderNumber: "ORD-96234", serviceTitle: "Full Home Deep Cleaning & Sanitization", unread: 0,
    messages: [
      { id: "m5", from: "provider", text: "Thank you for choosing Sparkle Cleaners! The job is marked complete.", time: "Sep 30, 4:40 PM" },
      { id: "m6", from: "customer", text: "Everything looks great, thanks a lot!", time: "Sep 30, 5:05 PM" },
    ],
  },
  {
    id: "th-3", providerId: "pro-3", orderNumber: "ORD-97003", serviceTitle: "Emergency Plumbing & Pipe Leak Fix", unread: 1,
    messages: [
      { id: "m7", from: "provider", text: "Can you share a photo of the leaking joint so we can bring the right parts?", time: "Oct 3, 2:15 PM" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Notifications                                                               */
/* -------------------------------------------------------------------------- */

export type NotificationType = "booking" | "payment" | "message" | "review" | "refund" | "system";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  time: string;
  read: boolean;
  href: string;
}

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  { id: "n1", type: "booking", title: "Booking accepted", body: "Tanvir Cooling Solutions accepted your AC Master Servicing request.", time: "10 min ago", read: false, href: "/account/my-orders/ord-101" },
  { id: "n2", type: "message", title: "New message", body: "Dhaka Plumbing Care asked for a photo of the leaking joint.", time: "2 hrs ago", read: false, href: "/account/messages" },
  { id: "n3", type: "payment", title: "Payment due", body: "Please pay $50.00 to confirm your AC servicing on Oct 6.", time: "5 hrs ago", read: false, href: "/checkout?order=ORD-98421" },
  { id: "n4", type: "review", title: "How was your cleaning?", body: "Rate Sparkle Cleaners to help other customers decide.", time: "Yesterday", read: true, href: "/account/reviews" },
  { id: "n5", type: "refund", title: "Refund processed", body: "$45.00 was refunded for cancelled order ORD-95110.", time: "2 weeks ago", read: true, href: "/account/my-orders/ord-104" },
  { id: "n6", type: "system", title: "Welcome to ServiceHub", body: "Use code WELCOME10 for 10% off your next booking.", time: "1 month ago", read: true, href: "/services" },
];

/* -------------------------------------------------------------------------- */
/* My reviews                                                                  */
/* -------------------------------------------------------------------------- */

export interface MyReview {
  id: string;
  orderNumber: string;
  serviceId: string;
  serviceTitle: string;
  providerName: string;
  image: string;
  rating: number;
  comment: string;
  date: string;
}

export const INITIAL_MY_REVIEWS: MyReview[] = [
  { id: "mr1", orderNumber: "ORD-94100", serviceId: "refrigerator-gas-cooling-fix", serviceTitle: "Refrigerator Cooling Diagnostic & Repair", providerName: "Tanvir Cooling Solutions", image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=800&auto=format&fit=crop", rating: 5, comment: "Diagnosed the issue in minutes and fixed it the same day.", date: "2026-08-14" },
  { id: "mr2", orderNumber: "ORD-93002", serviceId: "interior-wall-painting", serviceTitle: "Interior Wall Painting & Touch-up", providerName: "ColorCraft Painters", image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?q=80&w=800&auto=format&fit=crop", rating: 4, comment: "Great finish. Slight delay on day two.", date: "2026-07-02" },
];

/* -------------------------------------------------------------------------- */
/* Support                                                                     */
/* -------------------------------------------------------------------------- */

export type TicketStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";

export interface SupportTicket {
  id: string;
  subject: string;
  category: "Booking" | "Payment" | "Provider" | "Account" | "Other";
  orderNumber?: string;
  description: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  attachments: string[];
  conversation: { id: string; from: "customer" | "support"; text: string; time: string }[];
}

export const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: "TCK-1042", subject: "Charged twice for AC servicing", category: "Payment", orderNumber: "ORD-98421",
    description: "I see two pending charges on my card for the same booking.",
    status: "IN_REVIEW", createdAt: "2026-10-04", updatedAt: "2026-10-05", attachments: ["statement.png"],
    conversation: [
      { id: "c1", from: "customer", text: "I see two pending charges on my card for the same booking.", time: "Oct 4, 9:10 AM" },
      { id: "c2", from: "support", text: "Thanks for reaching out — we are checking with the payment gateway and will update you within 24 hours.", time: "Oct 4, 11:30 AM" },
      { id: "c3", from: "support", text: "One of the charges is an authorisation hold that will drop automatically in 2–3 days.", time: "Oct 5, 10:02 AM" },
    ],
  },
  {
    id: "TCK-0987", subject: "Provider arrived late", category: "Provider", orderNumber: "ORD-96234",
    description: "The cleaning team arrived 90 minutes late without notice.",
    status: "RESOLVED", createdAt: "2026-09-30", updatedAt: "2026-10-01", attachments: [],
    conversation: [
      { id: "c4", from: "customer", text: "The cleaning team arrived 90 minutes late without notice.", time: "Sep 30, 6:00 PM" },
      { id: "c5", from: "support", text: "We are sorry about that. A $10 credit has been added to your account.", time: "Oct 1, 9:15 AM" },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Misc: dashboard                                                             */
/* -------------------------------------------------------------------------- */

export function getServiceById(id: string): Service | undefined {
  return getStoredServices().find((s) => s.id === id);
}
