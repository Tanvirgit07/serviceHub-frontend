/**
 * Per-area switches from dummy data to the real backend API.
 * NEXT_PUBLIC_USE_BACKEND_ACCOUNT=true → customer Profile, Addresses, Settings (password + preferences)
 * and the forgot / reset password flow talk to the API. Unset/false keeps the dummy (localStorage) behaviour.
 */
export const USE_BACKEND_ACCOUNT = process.env.NEXT_PUBLIC_USE_BACKEND_ACCOUNT !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_PLATFORM=true → the site reads GET /public/platform and shows the maintenance banner
 * (Phase 2). Unset/false never calls the API.
 */
export const USE_BACKEND_PLATFORM = process.env.NEXT_PUBLIC_USE_BACKEND_PLATFORM !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_CATEGORIES=true → website category pages/filters, the provider Categories page and the
 * "Add service" category dropdown read the real categories from the API (Phase 3).
 */
export const USE_BACKEND_CATEGORIES = process.env.NEXT_PUBLIC_USE_BACKEND_CATEGORIES !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_BUSINESS=true → the provider Business Profile (incl. logo, cover and verification documents),
 * Business Settings and Staff pages talk to the API (Phase 4). Unset/false keeps the dummy (localStorage) behaviour.
 */
export const USE_BACKEND_BUSINESS = process.env.NEXT_PUBLIC_USE_BACKEND_BUSINESS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_CATALOG=true → the public service catalogue (/services, /search, service details,
 * home page service sections) and customer favorites read the real API (Phase 5). Unset/false keeps the dummy data.
 */
export const USE_BACKEND_CATALOG = process.env.NEXT_PUBLIC_USE_BACKEND_CATALOG !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_SERVICES=true → the provider service pages (All Services, Add, Edit, Details) talk to the
 * real /provider/services API (Phase 5). Unset/false keeps the dummy (localStorage) behaviour.
 */
export const USE_BACKEND_SERVICES = process.env.NEXT_PUBLIC_USE_BACKEND_SERVICES !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_ORDERS=true → booking flow, customer orders/bookings/calendar and the provider
 * orders + booking calendar talk to the real API (Phase 6). Unset/false keeps the dummy (localStorage) behaviour.
 */
export const USE_BACKEND_ORDERS = process.env.NEXT_PUBLIC_USE_BACKEND_ORDERS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_PAYMENTS=true → checkout, payment history, receipts, refund requests and the provider
 * Earnings / Transactions / Payouts pages talk to the real API (Phase 7).
 */
export const USE_BACKEND_PAYMENTS = process.env.NEXT_PUBLIC_USE_BACKEND_PAYMENTS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_REVIEWS=true → customer reviews, service/provider review lists and the provider Reviews
 * page talk to the real API (Phase 8).
 */
export const USE_BACKEND_REVIEWS = process.env.NEXT_PUBLIC_USE_BACKEND_REVIEWS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_NOTIFICATIONS=true → the bell dropdowns, Notifications pages and Messages (chat) of the
 * website and provider portal talk to the real API (Phase 9).
 */
export const USE_BACKEND_NOTIFICATIONS = process.env.NEXT_PUBLIC_USE_BACKEND_NOTIFICATIONS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_SUPPORT=true → Help & Support (tickets, attachments) and order disputes of the website and the
 * provider portal talk to the real API (Phase 10).
 */
export const USE_BACKEND_SUPPORT = process.env.NEXT_PUBLIC_USE_BACKEND_SUPPORT !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_SUBSCRIPTIONS=true → the provider "Plan & Billing" page (plans, trial, upgrade/downgrade, cancel, invoices)
 * and its sidebar entry (Phase 11).
 */
export const USE_BACKEND_SUBSCRIPTIONS = process.env.NEXT_PUBLIC_USE_BACKEND_SUBSCRIPTIONS !== "false";
/**
 * NEXT_PUBLIC_USE_BACKEND_ANALYTICS=true → the provider Customer List, CRM (segments, notes, follow-ups, tags) and Analytics pages
 * are computed from the real orders by the API (Phase 12).
 */
export const USE_BACKEND_ANALYTICS = process.env.NEXT_PUBLIC_USE_BACKEND_ANALYTICS !== "false";
