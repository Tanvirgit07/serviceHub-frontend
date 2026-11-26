# ServiceHub — Complete Project & Flow Guide

## 1. Projects (3 folders)

| Folder | What it is | Port | Run |
|---|---|---|---|
| `serviceHub-frontend ` (note trailing space) | Website + **Customer** dashboard (`/account`) + **Provider** dashboard (`/provider`) — Next.js 14 | 3000 | `npm run dev` |
| `serviceHub-dashboard` | **Admin** dashboard — Next.js 15 | 3001 | `npm run dev` |
| `serviceHub-backend` | API + DB (Express, Prisma, Neon) | 5100 | `npm run dev` |

Brand color: Royal Blue `#2563EB` (token `--primary`). Green only for success states.
Only sign in / sign up talk to the backend today; everything else uses dummy data (localStorage / seeded files).

## 2. Roles and where they live

| Role | Area | Guard |
|---|---|---|
| Visitor | Public website `/`, `/services`, `/categories`, `/providers/[id]`, `/about`, `/contact`, `/faq`, `/terms`, `/privacy` | none |
| Customer | `/account/*`, `/book/*`, `/checkout/*` | signed in |
| Provider | `/provider/*` (+ can also use `/account`) | signed in **and** role PROVIDER (else → `/account`) |
| Admin | separate app `serviceHub-dashboard` | demo login (below) |

Role guard = `serviceHub-frontend /src/middleware.ts`. To browse dashboards with dummy data without logging in:
- frontend `.env`: `DISABLE_ROUTE_GUARD=true`
- admin `.env.local`: `DISABLE_ROUTE_GUARD=true`

Role switch: provider sidebar → "Switch to customer view"; customer sidebar → "Switch to provider dashboard" (providers only).

Admin demo accounts: `admin@servicehub.com / admin123` (super admin), `support@servicehub.com / support123`.

## 3. End-to-end flow (all three roles)

1. **Customer** finds a service (`/services`) → Book now → `/book/[id]` → review → submit. Order is created as **PENDING**.
2. **Provider** sees it in `/provider/p_orders` and `/provider/p_calendar` → **Confirm** (or Decline).
3. **Customer** gets *Confirmed* → pays at `/checkout?order=…` (card `…0000` fails, `…1111` pending) → receipt PDF.
4. **Provider** marks **Completed** → earnings appear in `/provider/p_earnings` & `p_transactions`; can request a payout (`p_payouts`).
5. **Customer** reviews (`/account/reviews`) — **Provider** replies (`/provider/p_reviews`).
6. Problem? Customer opens a ticket (`/account/support`) → **Admin** handles it in *Support Tickets* / *Disputes*; refunds in *Refunds*; payouts approved in *Payouts*.
7. **Admin** verifies new businesses (*Verification Requests*), moderates services (*Service Moderation*), sets commissions, categories, plans, platform settings and reviews audit logs.

## 4. Page map

**Customer** `/account`: overview · my-orders(+id) · bookings(+id) · calendar · favorites · messages · notifications · reviews · addresses · profile · settings · support(+new,+id)

**Provider** `/provider`: dashboard · p_profile (business profile) · p_settings · p_staff · p_services(+create,+edit) · p_categories · p_orders(+id) · p_calendar · p_customer · p_crm · p_messages · p_notifications · p_reviews · p_earnings · p_transactions · p_payouts · p_analytics · p_support(+id)

**Admin** (`serviceHub-dashboard`): `/` overview · customers(+id) · providers(+id) · staff · roles · businesses(+id) · verifications · services(+id) · categories · moderation · orders(+id) · bookings · payments · refunds · commissions · payouts · subscriptions · disputes(+id) · reviews · support(+id) · reports · audit-logs · settings

## 5. Dummy data

- Customer/provider orders & services: `serviceHub-frontend /src/data/{servicesData,ordersData,customerData}.ts` and `src/data/provider/*` (shared localStorage; booking flow writes real-looking orders the provider sees).
- Admin: `serviceHub-dashboard/src/data/*` (seeded, deterministic).
- Admin actions (approve, suspend, refund …) update the page state but reset on reload (some settings persist in localStorage).
- Reset frontend dummy data: DevTools → Application → Clear storage.

## 6. Connecting the real backend later

Replace helper functions in the `src/data` files with calls through `src/lib/api-client.ts` (frontend) and `fetch`/React Query (admin). The admin `authorize()` in `serviceHub-dashboard/src/lib/auth.ts` should call the backend `/auth/signin` and require role ADMIN. The backend currently has no ADMIN role.




Written for: আপনি, একজন ডেভেলপার যিনি এই রোডম্যাপ ধরে ধাপে ধাপে ব্যাকএন্ড বানাবেন, আর প্রতিটা ধাপ শুরুর আগে আমাকে নির্দেশ হিসেবে দেবেন।

পুরো ফিচার-তালিকা আর ১৪টা ফেজের নির্দেশনা একটা ফাইলে লিখেছি: BACKEND_ROADMAP.md (প্রজেক্টের মূল ফোল্ডারে, SERVICEHUB_GUIDE.md-এর পাশে)। আমি ফাইলে কোড বা কোনো টেস্ট চালাইনি, ফাইলটা শুধু পরিকল্পনা।

ফাইলে যা আছে:

এখনকার অবস্থা: আপনার ব্যাকএন্ডে এখন কী আছে (মডেল, মডিউল) আর কী নেই।
ফিচারের পুরো তালিকা: কাস্টমার, প্রোভাইডার ও অ্যাডমিনের জন্য ডোমেইন ধরে, মোট ১২টা ডোমেইন।
কাজের চুক্তি: মডিউলের গঠন, রেসপন্স, লিস্টের সার্চ-ফিল্টার, অর্থের নিয়ম, ডিলিটের নিয়ম, অডিট।
১৪ ফেজ, প্রতিটায় লক্ষ্য, Prisma মডেল, রোল অনুযায়ী endpoint-এর টেবিল, ব্যবসায়িক নিয়ম, কোন ফ্রন্টএন্ড পেজ ডামি থেকে API-তে যাবে, "কখন শেষ" শর্ত, আর আমাকে দেওয়ার জন্য তৈরি নির্দেশ।
অগ্রগতির ছক আর ফেজ চালানোর ৫ ধাপের টেমপ্লেট।
ফেজের ক্রম:

ফেজ	কী হবে
০	ভিত্তি: কনভেনশন, CORS, আপলোড, seed, টেস্ট সেটআপ
১	Auth, রোল (ADMIN যোগ), ইউজার ও স্টাফ ব্যবস্থাপনা
২	Platform settings আর Audit logs
৩	Categories
৪	Business onboarding ও verification
৫	Services, সার্চ, moderation
৬	Orders ও bookings (state machine)
৭	Payments, refunds, commissions, payouts
৮	Reviews
৯	Notifications ও messages
১০	Support ও disputes
১১	Subscriptions
১২	CRM, analytics, reports
১৩	Security, ডক, CI, ডিপ্লয়
আমার পরামর্শ: ফেজ ০ আর ১ একসাথে ধরে শুরু করুন। তাহলে অ্যাডমিন আসল লগইন পাবে, আর বাকি সব ফেজ রোল-চেকের ওপর দাঁড়াতে পারবে।

দুটো জিনিস মাথায় রাখবেন:

রোডম্যাপের endpoint-নাম আমার প্রস্তাবিত খসড়া, চূড়ান্ত নয়। প্রতিটা ফেজ শুরুর আগে আমি স্কিমা আর endpoint তালিকা দেখাব, আপনি OK দিলে কোড লিখব।
ফেজ ৭ (পেমেন্ট) আর ৯ (ইমেইল/SMS) বাইরের সার্ভিসের ওপর নির্ভর করে। কোন গেটওয়ে (SSLCommerz, bKash, Stripe) আর কোন ইমেইল/SMS প্রোভাইডার ব্যবহার করবেন, ওই ফেজের আগে ঠিক করে রাখবেন।
ফাইলটা ক্লড-এর পেজ হিসেবে (শেয়ার করার মতো) প্রকাশ করতে চাইলে বলুন।