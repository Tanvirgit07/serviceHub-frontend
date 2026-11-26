/**
 * Per-area switches from dummy data to the real backend API.
 * NEXT_PUBLIC_USE_BACKEND_ACCOUNT=true → customer Profile, Addresses, Settings (password + preferences)
 * and the forgot / reset password flow talk to the API. Unset/false keeps the dummy (localStorage) behaviour.
 */
export const USE_BACKEND_ACCOUNT = process.env.NEXT_PUBLIC_USE_BACKEND_ACCOUNT === "true";
