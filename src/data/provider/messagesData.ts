export interface PMessage { id: string; from: "provider" | "customer"; text: string; time: string }
export interface PThread {
  id: string;
  customer: string;
  avatar: string;
  orderNumber: string;
  orderId: string;
  serviceTitle: string;
  unread: number;
  online: boolean;
  messages: PMessage[];
}

export const SEED_THREADS: PThread[] = [
  {
    id: "pt-1", customer: "Tanvir Ahmed", avatar: "https://i.pravatar.cc/150?img=68", orderNumber: "ORD-98421", orderId: "ord-101", serviceTitle: "AC Master Servicing & Gas Refill", unread: 1, online: true,
    messages: [
      { id: "a1", from: "customer", text: "Hi! Can your technician bring a ladder? The outdoor unit is on the 3rd floor balcony.", time: "Oct 3, 10:12 AM" },
      { id: "a2", from: "provider", text: "Hello Tanvir, yes — our team carries a ladder and safety harness.", time: "Oct 3, 10:20 AM" },
      { id: "a3", from: "provider", text: "We will arrive between 10 AM and 12 PM on Oct 6.", time: "Oct 3, 10:21 AM" },
      { id: "a4", from: "customer", text: "Perfect, I'll keep the AC remote handy for testing.", time: "Oct 5, 6:02 PM" },
    ],
  },
  {
    id: "pt-2", customer: "Sarah Rahman", avatar: "https://i.pravatar.cc/150?img=5", orderNumber: "ORD-97450", orderId: "ord-102", serviceTitle: "Full Home Deep Cleaning & Sanitization", unread: 0, online: false,
    messages: [
      { id: "b1", from: "provider", text: "Your deep cleaning is marked complete. Thank you for booking with us!", time: "Sep 29, 4:40 PM" },
      { id: "b2", from: "customer", text: "Everything looks great, thanks a lot!", time: "Sep 29, 5:05 PM" },
    ],
  },
  {
    id: "pt-3", customer: "Kamal Hossain", avatar: "https://i.pravatar.cc/150?img=53", orderNumber: "ORD-96502", orderId: "ord-103", serviceTitle: "Emergency Plumbing & Pipe Leak Fix", unread: 2, online: true,
    messages: [
      { id: "c1", from: "customer", text: "The kitchen sink pipe joint is dripping again. Can you come tomorrow morning?", time: "Oct 3, 2:15 PM" },
      { id: "c2", from: "customer", text: "I can share a photo if that helps.", time: "Oct 3, 2:16 PM" },
    ],
  },
  {
    id: "pt-4", customer: "Nusrat Jahan", avatar: "https://i.pravatar.cc/150?img=47", orderNumber: "ORD-96988", orderId: "ord-104", serviceTitle: "Sofa & Carpet Steam Shampooing", unread: 0, online: false,
    messages: [
      { id: "d1", from: "customer", text: "Do you also clean curtains?", time: "Oct 1, 11:00 AM" },
      { id: "d2", from: "provider", text: "Yes! We offer steam curtain cleaning at $12 per panel.", time: "Oct 1, 11:30 AM" },
    ],
  },
];

export const THREADS_KEY = "servicehub_provider_threads_v1";
