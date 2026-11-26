# ServiceHub — Customer Flow Guide

Brand color: **Royal Blue** `hsl(221 83% 53%)` (`#2563EB`) — defined once as `--primary` in `src/app/globals.css`
(light + dark). Green is kept only for success states (paid, completed, verified).
Font: Montserrat. Dummy data only (localStorage) — no backend needed.

Run: `npm run dev` → http://localhost:3000

## 1. Customer journey (end to end)

1. **Home `/`** → search or pick a category.
2. **Explore `/services`** (or `/search?q=`, `/categories`) → filter / sort → open a service.
3. **Service Details `/services/[id]`** → check price, reviews, provider (`/providers/[id]`) → **Book now**.
4. **Booking Form `/book/[id]`** → date, time slot, address, requirements, attachments, contact.
5. **Review `/book/[id]/review`** → check summary, apply coupon (`WELCOME10`, `HUB5`), accept terms.
   Not signed in? A card asks to sign in/up; your selection is kept and you return here.
6. **Confirm** → order is created with status **PENDING** → **`/book/confirmation?order=ORD-…`**
   (request sent ≠ accepted by provider).
7. **Provider accepts** (Provider portal `/provider/p_orders` → Confirm) → customer sees *Confirmed*.
8. **Pay `/checkout?order=ORD-…`** → card / bKash / Nagad / cash → **`/checkout/result`**
   (card ending `0000` = failed, `1111` = pending, others = success; receipt PDF on success).
9. **Service delivered** → provider marks *Completed*.
10. **Review & support** → `/account/reviews` (only completed orders) · `/account/support`.

## 2. Page map

| Area | Route |
|---|---|
| Public | `/`, `/services`, `/search`, `/categories`, `/services/[id]`, `/providers/[id]`, `/about`, `/contact`, `/faq`, `/terms`, `/privacy` |
| Auth | `/signin`, `/signup`, `/forgot-password` (all honour `?callbackUrl=`) |
| Booking | `/book/[id]` → `/book/[id]/review` → `/book/confirmation` → `/checkout` → `/checkout/result` |
| Dashboard `/account` | overview · `my-orders` (+`[orderId]`) · `bookings` (+`[bookingId]`) · `calendar` · `favorites` · `messages` · `notifications` · `reviews` · `addresses` · `profile` · `settings` · `support` (+`new`, `[ticketId]`) |

## 3. Folder structure

```
src/app/
  (public)/     website pages + Navbar/Footer layout
  (auth)/       sign in / up / forgot password
  (booking)/    focused booking + checkout layout (no site nav)
  (customer)/account/   dashboard (sidebar layout) — each page: page.tsx + _components/
  provider/     provider portal (unchanged)
src/components/customer/  shared UI: CustomerShell, ServiceCard, StatCard, StatusBadge, PageHeader, Stars, ...
src/data/
  servicesData.ts  ordersData.ts   shared with provider portal (same localStorage)
  customerData.ts  categories, providers, reviews, FAQ, addresses, messages, notifications, tickets, pricing
```

## 4. Dummy-data notes

- Orders made in the booking flow are saved to the same store the provider portal reads.
- Persisted in localStorage: orders, services, favorites, addresses, reviews, profile, settings, tickets.
  Messages and notifications reset on reload.
- Reset everything: DevTools → Application → Local/Session Storage → Clear.

## 5. Changing the brand color

Edit `--primary` and `--ring` (and `--chart-1`) in `src/app/globals.css`, plus the loader color in `src/app/layout.tsx`.
Everything else follows the tokens.

## 6. Replacing dummy data with the real API

Swap the helper functions in `src/data/*` (`getStoredOrders`, `createStoredOrder`, `getStoredServices`, ...)
with calls from `src/lib/api-client.ts`; pages only use those helpers.
