/**
 * Same env switch as the provider portal's business pages (NEXT_PUBLIC_USE_BACKEND_BUSINESS).
 * Kept in a plain module (no "use client") so server components get the real boolean.
 */
export const USE_LIVE_PROVIDER_PAGE = process.env.NEXT_PUBLIC_USE_BACKEND_BUSINESS !== "false";
