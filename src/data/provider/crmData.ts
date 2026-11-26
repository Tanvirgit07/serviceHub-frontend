import type { CustomerRecord } from "@/app/provider/p_customer/_components/PCustomerDetails";
import { REF_DATE, daysBetween } from "./shared";

export const INITIAL_CUSTOMERS: CustomerRecord[] = [
  {
    id: "cust-001",
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed@example.com",
    phone: "+880 1712-345678",
    address: "House 42, Road 11, Block D, Banani, Dhaka",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
    joinedDate: "Aug 2025",
    totalBookings: 4,
    totalSpent: 205,
    lastService: "AC Master Servicing & Gas Refill",
    lastServiceDate: "2026-10-02",
    status: "Repeat Client",
    notes: "Prefers morning slots before 12 PM. Please call 15 minutes before arriving at the building.",
    bookings: [
      {
        orderNumber: "ORD-98421",
        serviceTitle: "AC Master Servicing & Gas Refill",
        category: "Appliances",
        date: "2026-10-02",
        amount: 50,
        status: "CONFIRMED",
      },
      {
        orderNumber: "ORD-97814",
        serviceTitle: "Full Home Deep Cleaning & Sanitization",
        category: "Cleaning",
        date: "2026-09-28",
        amount: 70,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-96502",
        serviceTitle: "Emergency Plumbing & Pipe Leak Fix",
        category: "Plumbing",
        date: "2026-10-03",
        amount: 40,
        status: "PENDING",
      },
      {
        orderNumber: "ORD-95110",
        serviceTitle: "Electrical Circuit & Switchboard Repair",
        category: "Electrical",
        date: "2026-09-15",
        amount: 45,
        status: "CANCELLED",
      },
    ],
  },
  {
    id: "cust-002",
    name: "Sarah Rahman",
    email: "sarah.rahman@gmail.com",
    phone: "+880 1819-234567",
    address: "Apt 5B, Green Valley Residences, Gulshan 2, Dhaka",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=400&auto=format&fit=crop",
    joinedDate: "Jan 2026",
    totalBookings: 3,
    totalSpent: 185,
    lastService: "Full Home Deep Cleaning & Sanitization",
    lastServiceDate: "2026-09-29",
    status: "Repeat Client",
    notes: "Has friendly pets at home. Eco-friendly cleaning detergents preferred.",
    bookings: [
      {
        orderNumber: "ORD-97450",
        serviceTitle: "Full Home Deep Cleaning & Sanitization",
        category: "Cleaning",
        date: "2026-09-29",
        amount: 75,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-94210",
        serviceTitle: "Sofa & Upholstery Steam Wash",
        category: "Cleaning",
        date: "2026-08-14",
        amount: 65,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-92100",
        serviceTitle: "Kitchen Chimney & Exhaust Cleaning",
        category: "Appliances",
        date: "2026-06-10",
        amount: 45,
        status: "COMPLETED",
      },
    ],
  },
  {
    id: "cust-003",
    name: "Kamal Hossain",
    email: "kamal.hossain@outlook.com",
    phone: "+880 1914-789012",
    address: "Plot 18, Sector 4, Uttara, Dhaka",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop",
    joinedDate: "May 2026",
    totalBookings: 2,
    totalSpent: 95,
    lastService: "Emergency Plumbing & Pipe Leak Fix",
    lastServiceDate: "2026-10-01",
    status: "Active Client",
    notes: "Security gate requires visitor ID entry before coming up to 4th floor.",
    bookings: [
      {
        orderNumber: "ORD-98112",
        serviceTitle: "Emergency Plumbing & Pipe Leak Fix",
        category: "Plumbing",
        date: "2026-10-01",
        amount: 45,
        status: "CONFIRMED",
      },
      {
        orderNumber: "ORD-96102",
        serviceTitle: "Water Pump & Pressure Motor Tuning",
        category: "Plumbing",
        date: "2026-07-22",
        amount: 50,
        status: "COMPLETED",
      },
    ],
  },
  {
    id: "cust-004",
    name: "Nusrat Jahan",
    email: "nusrat.jahan@yahoo.com",
    phone: "+880 1611-345987",
    address: "Flat 3A, Lakeview Heights, Dhanmondi 27, Dhaka",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=400&auto=format&fit=crop",
    joinedDate: "Sep 2026",
    totalBookings: 1,
    totalSpent: 55,
    lastService: "Electrical Circuit & Switchboard Repair",
    lastServiceDate: "2026-10-03",
    status: "New Client",
    notes: "Urgent fix requested for main living room breaker.",
    bookings: [
      {
        orderNumber: "ORD-98920",
        serviceTitle: "Electrical Circuit & Switchboard Repair",
        category: "Electrical",
        date: "2026-10-03",
        amount: 55,
        status: "PENDING",
      },
    ],
  },
  {
    id: "cust-005",
    name: "Arif Mahmud",
    email: "arif.mahmud@bdtech.com",
    phone: "+880 1715-998877",
    address: "House 7, Road 5, Block C, Bashundhara R/A, Dhaka",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=400&auto=format&fit=crop",
    joinedDate: "Nov 2025",
    totalBookings: 5,
    totalSpent: 290,
    lastService: "AC Deep Foam Cleaning & Coil Check",
    lastServiceDate: "2026-09-25",
    status: "Repeat Client",
    notes: "Regular commercial office maintenance client. Requires invoice copy for company records.",
    bookings: [
      {
        orderNumber: "ORD-97100",
        serviceTitle: "AC Deep Foam Cleaning & Coil Check",
        category: "Appliances",
        date: "2026-09-25",
        amount: 60,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-95430",
        serviceTitle: "Comprehensive AC Gas Leak Repair",
        category: "Appliances",
        date: "2026-08-04",
        amount: 80,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-93210",
        serviceTitle: "Circuit Breaker Diagnostic",
        category: "Electrical",
        date: "2026-06-18",
        amount: 50,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-91040",
        serviceTitle: "Air Quality Filter Replacement",
        category: "Appliances",
        date: "2026-04-12",
        amount: 60,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-89200",
        serviceTitle: "Preventative Maintenance Check",
        category: "Appliances",
        date: "2026-02-19",
        amount: 40,
        status: "COMPLETED",
      },
    ],
  },
  {
    id: "cust-006",
    name: "Farhana Akter",
    email: "farhana.akter@gmail.com",
    phone: "+880 1518-654321",
    address: "Suite 402, Rosewood Tower, Mirpur DOHS, Dhaka",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=400&auto=format&fit=crop",
    joinedDate: "Jul 2026",
    totalBookings: 2,
    totalSpent: 110,
    lastService: "Kitchen Water Purifier Installation",
    lastServiceDate: "2026-09-18",
    status: "Active Client",
    notes: "Available on weekends only. Flexible with appointment time.",
    bookings: [
      {
        orderNumber: "ORD-96840",
        serviceTitle: "Kitchen Water Purifier Installation",
        category: "Appliances",
        date: "2026-09-18",
        amount: 50,
        status: "COMPLETED",
      },
      {
        orderNumber: "ORD-95200",
        serviceTitle: "Bathroom Plumbing Fixture Upgrade",
        category: "Plumbing",
        date: "2026-07-30",
        amount: 60,
        status: "COMPLETED",
      },
    ],
  },
];

/* ------------------------------ CRM helpers ------------------------------- */
export type Segment = "NEW" | "RETURNING" | "VIP" | "AT_RISK";

export const SEGMENT_LABEL: Record<Segment, string> = { NEW: "New", RETURNING: "Returning", VIP: "VIP", AT_RISK: "At risk" };

export function segmentOf(c: CustomerRecord): Segment {
  if (daysBetween(c.lastServiceDate, REF_DATE) > 30 && c.status !== "New Client") return "AT_RISK";
  if (c.totalSpent >= 180) return "VIP";
  if (c.status === "New Client") return "NEW";
  return "RETURNING";
}

export interface CrmNote { id: string; customerId: string; text: string; date: string }
export interface CrmMeta { tags: string[]; followUp?: string }

export const NOTES_KEY = "servicehub_provider_crm_notes_v1";
export const META_KEY = "servicehub_provider_crm_meta_v1";

export const SEED_NOTES: CrmNote[] = [
  { id: "n1", customerId: "cust-001", text: "Prefers morning slots. Offered annual AC maintenance plan.", date: "2026-10-03" },
];

export const SEED_META: Record<string, CrmMeta> = {
  "cust-001": { tags: ["AC plan", "Morning"], followUp: "2026-10-14" },
};

export const SUGGESTED_TAGS = ["VIP", "Corporate", "Pets at home", "Morning", "Evening", "Price sensitive", "Referral"];
