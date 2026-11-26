export interface ProviderReview {
  id: string;
  customer: string;
  avatar: string;
  rating: number;
  service: string;
  orderNumber: string;
  date: string;
  comment: string;
}

const A = (n: number) => `https://i.pravatar.cc/150?img=${n}`;

export const PROVIDER_REVIEWS: ProviderReview[] = [
  { id: "rv-1", customer: "Rahim Chowdhury", avatar: A(14), rating: 5, service: "AC Master Servicing & Gas Refill", orderNumber: "ORD-97120", date: "2026-10-09", comment: "Punctual, polite, and extremely thorough. My AC is cooling like brand new!" },
  { id: "rv-2", customer: "Nusrat Jahan", avatar: A(47), rating: 5, service: "Full Home Deep Cleaning & Sanitization", orderNumber: "ORD-96988", date: "2026-10-07", comment: "Outstanding cleaning crew. Left the entire apartment spotless." },
  { id: "rv-3", customer: "Kamal Hossain", avatar: A(53), rating: 5, service: "Emergency Plumbing & Pipe Leak Fix", orderNumber: "ORD-96870", date: "2026-10-05", comment: "Arrived within 30 minutes and fixed the master bathroom leak immediately." },
  { id: "rv-4", customer: "Sarah Rahman", avatar: A(5), rating: 4, service: "Full Home Deep Cleaning & Sanitization", orderNumber: "ORD-97450", date: "2026-09-30", comment: "Great result overall. They arrived about 20 minutes late but called ahead." },
  { id: "rv-5", customer: "Tanvir Ahmed", avatar: A(68), rating: 5, service: "AC Master Servicing & Gas Refill", orderNumber: "ORD-95001", date: "2026-09-26", comment: "Second time booking. Consistent quality and fair price." },
  { id: "rv-6", customer: "Mahmud Alam", avatar: A(33), rating: 3, service: "Refrigerator Cooling Diagnostic & Repair", orderNumber: "ORD-94410", date: "2026-09-21", comment: "Fixed the problem but needed a second visit for the spare part." },
  { id: "rv-7", customer: "Farhana Begum", avatar: A(20), rating: 5, service: "Sofa & Carpet Steam Shampooing", orderNumber: "ORD-93980", date: "2026-09-14", comment: "Carpet looks new. Very careful with the furniture." },
  { id: "rv-8", customer: "Imran Sheikh", avatar: A(12), rating: 4, service: "Electrical Circuit & Switchboard Repair", orderNumber: "ORD-93555", date: "2026-09-08", comment: "Neat wiring work and explained the safety issues clearly." },
  { id: "rv-9", customer: "Lamia Chowdhury", avatar: A(26), rating: 5, service: "Bathroom Deep Scrub & Scale Removal", orderNumber: "ORD-93001", date: "2026-08-29", comment: "Tiles are shining again. Worth every penny." },
  { id: "rv-10", customer: "Jamal Uddin", avatar: A(59), rating: 2, service: "Interior Wall Painting & Touch-up", orderNumber: "ORD-92210", date: "2026-08-17", comment: "Paint finish was uneven in one corner and cleanup took long." },
  { id: "rv-11", customer: "Rima Sultana", avatar: A(41), rating: 5, service: "AC Master Servicing & Gas Refill", orderNumber: "ORD-91880", date: "2026-08-04", comment: "Super professional team, transparent about charges." },
  { id: "rv-12", customer: "Arif Hossain", avatar: A(8), rating: 4, service: "Emergency Plumbing & Pipe Leak Fix", orderNumber: "ORD-91450", date: "2026-07-22", comment: "Quick response and clean work area." },
];

export const REVIEW_REPLIES_KEY = "servicehub_provider_review_replies_v1";
export const REVIEW_REPORTS_KEY = "servicehub_provider_review_reports_v1";
export const SEED_REPLIES: Record<string, string> = {
  "rv-4": "Thank you Sarah! Sorry about the delay — we have improved our scheduling buffer.",
  "rv-9": "Thanks Lamia, we're glad you love the result!",
};
