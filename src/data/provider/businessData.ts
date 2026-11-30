/**
 * Dummy data for provider dashboard part 1 (business settings, staff, categories,
 * calendar availability, notifications, support). Own file — shared data files untouched.
 */

export const CURRENT_PROVIDER_ID = "pro-1";

/* ------------------------------ settings --------------------------------- */
export const WEEK_DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

export interface DayHours { open: boolean; from: string; to: string }
export interface BusinessSettings {
  hours: Record<string, DayHours>;
  areas: string[];
  booking: { autoAccept: boolean; minNoticeHours: number; maxPerDay: number; cancellationHours: number; bufferMinutes: number };
  pricing: { currency: "USD" | "BDT"; taxPercent: number; showFeeBreakdown: boolean; travelFee: number };
  payments: { card: boolean; bkash: boolean; nagad: boolean; cash: boolean };
  notifications: { newOrder: boolean; orderUpdates: boolean; payouts: boolean; reviews: boolean; marketing: boolean; email: boolean; sms: boolean };
  active: boolean;
}

export const DEFAULT_SETTINGS: BusinessSettings = {
  hours: Object.fromEntries(
    WEEK_DAYS.map((d) => [d, { open: d !== "Friday", from: d === "Thursday" ? "09:00" : "09:00", to: d === "Thursday" ? "17:00" : "20:00" }])
  ),
  areas: ["Banani", "Gulshan 1 & 2", "Uttara", "Dhanmondi", "Bashundhara R/A", "Mohakhali"],
  booking: { autoAccept: false, minNoticeHours: 12, maxPerDay: 8, cancellationHours: 24, bufferMinutes: 30 },
  pricing: { currency: "USD", taxPercent: 0, showFeeBreakdown: true, travelFee: 0 },
  payments: { card: true, bkash: true, nagad: true, cash: true },
  notifications: { newOrder: true, orderUpdates: true, payouts: true, reviews: true, marketing: false, email: true, sms: true },
  active: true,
};
export const SETTINGS_KEY = "servicehub_provider_settings_v1";

/* -------------------------------- staff ---------------------------------- */
export type StaffRole =
  | "Manager"
  | "Technician"
  | "Cleaner"
  | "Support"
  | "Plumber"
  | "Electrician"
  | "Painter"
  | "Carpenter"
  | "Appliance Tech"
  | "Helper"
  | "Specialist";
export type StaffStatus = "Active" | "On leave" | "Inactive";
export interface StaffMember {
  id: string; name: string; role: StaffRole; phone: string; email: string; status: StaffStatus;
  avatar: string; services: number; rating: number; jobs: number; joined: string;
  skills?: string[]; payType?: "FIXED_MONTHLY" | "FIXED_DAILY" | "PERCENTAGE" | "PER_JOB"; payAmount?: number;
  accountLinked?: boolean; invitePending?: boolean; inviteUrl?: string | null;
}
export const STAFF_ROLES: StaffRole[] = [
  "Manager", "Technician", "Plumber", "Electrician", "Appliance Tech",
  "Painter", "Carpenter", "Cleaner", "Helper", "Support", "Specialist",
];
export const STAFF_STATUSES: StaffStatus[] = ["Active", "On leave", "Inactive"];

export const INITIAL_STAFF: StaffMember[] = [
  { id: "st-1", name: "Rafiqul Islam", role: "Manager", phone: "+880 1711-200100", email: "rafiq@tanvircooling.com", status: "Active", avatar: "https://i.pravatar.cc/150?img=52", services: 6, rating: 4.9, jobs: 214, joined: "2023-02-10" },
  { id: "st-2", name: "Sajid Hasan", role: "Technician", phone: "+880 1811-300200", email: "sajid@tanvircooling.com", status: "Active", avatar: "https://i.pravatar.cc/150?img=13", services: 4, rating: 4.8, jobs: 188, joined: "2023-05-22" },
  { id: "st-3", name: "Mizanur Rahman", role: "Technician", phone: "+880 1911-400300", email: "mizan@tanvircooling.com", status: "On leave", avatar: "https://i.pravatar.cc/150?img=14", services: 3, rating: 4.7, jobs: 143, joined: "2023-09-01" },
  { id: "st-4", name: "Shirin Akter", role: "Support", phone: "+880 1611-500400", email: "shirin@tanvircooling.com", status: "Active", avatar: "https://i.pravatar.cc/150?img=47", services: 0, rating: 4.9, jobs: 0, joined: "2024-01-15" },
  { id: "st-5", name: "Kabir Hossain", role: "Cleaner", phone: "+880 1511-600500", email: "kabir@tanvircooling.com", status: "Inactive", avatar: "https://i.pravatar.cc/150?img=33", services: 2, rating: 4.5, jobs: 61, joined: "2024-03-30" },
];
export const STAFF_KEY = "servicehub_provider_staff_v1";

/* ------------------------------ categories ------------------------------- */
export interface CategoryRequest { id: string; name: string; reason: string; status: "Pending" | "Approved" | "Rejected"; date: string }
export const INITIAL_CATEGORY_REQUESTS: CategoryRequest[] = [
  { id: "cr-1", name: "Water Purifier Service", reason: "We already service RO units for customers.", status: "Approved", date: "2026-09-18" },
  { id: "cr-2", name: "Solar Panel Cleaning", reason: "New demand from Uttara apartments.", status: "Pending", date: "2026-11-20" },
];
export const CATEGORY_ACTIVE_KEY = "servicehub_provider_categories_v1";
export const CATEGORY_REQUEST_KEY = "servicehub_provider_category_requests_v1";

/* ------------------------------ availability ----------------------------- */
export interface BlockedDate { id: string; date: string; reason: string }
export const INITIAL_BLOCKED: BlockedDate[] = [
  { id: "bd-1", date: "2026-12-16", reason: "Victory Day" },
  { id: "bd-2", date: "2026-12-25", reason: "Team off-site" },
];
export const BLOCKED_KEY = "servicehub_provider_blocked_dates_v1";

/* ---------------------------- notifications ------------------------------ */
export type PNotifType = "orders" | "payments" | "reviews" | "system";
export interface ProviderNotification { id: string; type: PNotifType; title: string; body: string; time: string; today: boolean; read: boolean; href: string }
export const INITIAL_PNOTIFS: ProviderNotification[] = [
  { id: "pn1", type: "orders", title: "New booking request", body: "Tanvir Ahmed requested AC Master Servicing for Oct 6.", time: "10 min ago", today: true, read: false, href: "/provider/p_orders" },
  { id: "pn2", type: "reviews", title: "New 5-star review", body: "Sarah K. rated your AC servicing 5 stars.", time: "1 hr ago", today: true, read: false, href: "/provider/p_reviews" },
  { id: "pn3", type: "payments", title: "Payment received", body: "$50.00 for ORD-98421 has been added to your balance.", time: "3 hrs ago", today: true, read: false, href: "/provider/p_transactions" },
  { id: "pn4", type: "orders", title: "Booking rescheduled", body: "Customer moved ORD-97003 to Oct 8, 2:00 PM.", time: "Yesterday", today: false, read: true, href: "/provider/p_calendar" },
  { id: "pn5", type: "payments", title: "Weekly payout sent", body: "$280.00 was transferred to your City Bank account.", time: "Yesterday", today: false, read: true, href: "/provider/p_payouts" },
  { id: "pn6", type: "system", title: "Verification approved", body: "Your business documents have been verified. Welcome aboard!", time: "3 days ago", today: false, read: true, href: "/provider/p_profile" },
  { id: "pn7", type: "orders", title: "Order cancelled", body: "ORD-95110 was cancelled by the customer.", time: "1 week ago", today: false, read: true, href: "/provider/p_orders" },
  { id: "pn8", type: "system", title: "New feature: Booking calendar", body: "Block out dates and manage availability from the calendar.", time: "2 weeks ago", today: false, read: true, href: "/provider/p_calendar" },
];
export const PNOTIF_KEY = "servicehub_provider_notifications_v1";

/* -------------------------------- support -------------------------------- */
export type ProviderTicketStatus = "OPEN" | "IN_REVIEW" | "RESOLVED";
export interface ProviderTicket {
  id: string; subject: string; category: string; orderNumber?: string; description: string; status: ProviderTicketStatus;
  createdAt: string; updatedAt: string; conversation: { id: string; from: "provider" | "support"; text: string; time: string }[];
}
export const TICKET_CATEGORIES = ["Payouts", "Verification", "Orders", "Customer dispute", "Technical issue", "Other"];
export const INITIAL_PTICKETS: ProviderTicket[] = [
  {
    id: "PTK-2031", subject: "Payout delayed by 2 days", category: "Payouts", description: "My weekly payout has not arrived in my bank account yet.",
    status: "IN_REVIEW", createdAt: "2026-11-18", updatedAt: "2026-11-19",
    conversation: [
      { id: "c1", from: "provider", text: "My weekly payout has not arrived in my bank account yet.", time: "Nov 18, 10:05 AM" },
      { id: "c2", from: "support", text: "Thanks for reporting. We are checking with the bank and will update you within 24 hours.", time: "Nov 18, 12:40 PM" },
    ],
  },
  {
    id: "PTK-1988", subject: "Update trade licence document", category: "Verification", description: "I renewed my trade licence and want to upload the new copy.",
    status: "RESOLVED", createdAt: "2026-10-30", updatedAt: "2026-11-01",
    conversation: [
      { id: "c3", from: "provider", text: "I renewed my trade licence and want to upload the new copy.", time: "Oct 30, 9:00 AM" },
      { id: "c4", from: "support", text: "Please upload it from Business Profile → Verification. We have enabled the upload for you.", time: "Oct 30, 11:20 AM" },
      { id: "c5", from: "support", text: "Document received and approved. Closing this ticket.", time: "Nov 1, 3:10 PM" },
    ],
  },
];
export const PTICKET_KEY = "servicehub_provider_tickets_v1";

export const PROVIDER_FAQS = [
  { q: "When do I get paid?", a: "Payouts run every Thursday for orders completed up to Wednesday. Funds reach your bank or mobile wallet within 1–2 business days." },
  { q: "How does verification work?", a: "Upload your trade licence, owner NID and TIN in Business Profile. Our team reviews documents within 2 business days and you will be notified." },
  { q: "What is the platform commission?", a: "ServiceHub charges a category-based commission (8–15%) on each completed order. You can see the exact fee on every order and transaction." },
  { q: "A customer cancelled late. Do I get paid?", a: "If the customer cancels inside your cancellation window you may receive a cancellation fee. Adjust the window in Business Settings." },
  { q: "How do I respond to bad reviews?", a: "Open Reviews and use Reply. Stay professional — public replies help future customers. Abusive reviews can be reported to support." },
  { q: "Can I add staff members?", a: "Yes. Add technicians and cleaners in Staff Management and assign them to jobs. Staff do not need their own accounts." },
  { q: "How do I pause my business?", a: "Use Deactivate in Business Settings → Danger zone, or block individual dates from the Booking Calendar." },
];
