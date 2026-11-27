import type { ApiOrder, ApiOrderStatus, ApiPaymentMethod, ApiSlot, OrderCounts, SlotReason } from "./api";

export const STATUS_LABEL: Record<ApiOrderStatus, string> = {
  PENDING: "Pending", CONFIRMED: "Confirmed", IN_PROGRESS: "In progress", COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No-show",
};
export const STATUS_VARIANT: Record<ApiOrderStatus, "warning" | "info" | "success" | "danger" | "muted"> = {
  PENDING: "warning", CONFIRMED: "info", IN_PROGRESS: "info", COMPLETED: "success", CANCELLED: "danger", NO_SHOW: "muted",
};
/** One-line explanation of what a status means for the customer. */
export const STATUS_HINT: Record<ApiOrderStatus, string> = {
  PENDING: "Waiting for the provider to accept", CONFIRMED: "Confirmed by the provider", IN_PROGRESS: "The provider is working on it",
  COMPLETED: "Service completed", CANCELLED: "This order was cancelled", NO_SHOW: "Marked as a no-show",
};

export const PAYMENT_METHODS: ApiPaymentMethod[] = ["CARD", "BKASH", "NAGAD", "CASH"];
export const PAYMENT_LABEL: Record<ApiPaymentMethod, string> = { CARD: "Card", BKASH: "bKash", NAGAD: "Nagad", CASH: "Cash" };

/** Platform `paymentMethods` come lower-case ("card"); keep only the ones an order can use. */
export const allowedPaymentMethods = (platform: string[] | undefined): ApiPaymentMethod[] =>
  PAYMENT_METHODS.filter((m) => (platform ?? []).some((p) => p.toUpperCase() === m));

export const SLOT_REASON_TEXT: Record<SlotReason, string> = {
  min_notice: "Too soon to book", too_far: "Too far ahead", blocked: "Provider unavailable", day_full: "Fully booked", booked: "Already booked",
};
export const slotReasonText = (s: ApiSlot) => (s.reason ? SLOT_REASON_TEXT[s.reason] : "Unavailable");

/** Hour (0-23) a slot starts at, read from the API's local "HH:mm – HH:mm" label. */
export const slotStartHour = (s: ApiSlot): number => {
  const m = s.label.match(/^(\d{1,2}):/);
  return m ? Number(m[1]) : 0;
};

export const addressLine = (a: ApiOrder["address"]): string => (a ? [a.line1, a.area, a.city].filter(Boolean).join(", ") : "");

/** Tab counts → total across all statuses. */
export const totalCount = (c: OrderCounts): number => Object.values(c).reduce((s, n) => s + n, 0);
export const sumCounts = (c: OrderCounts, keys: ApiOrderStatus[]): number => keys.reduce((s, k) => s + (c[k] ?? 0), 0);

export const isActive = (o: Pick<ApiOrder, "status">) => o.status === "PENDING" || o.status === "CONFIRMED";
/** Cancel / reschedule are only possible while PENDING or CONFIRMED. */
export const canModify = isActive;

/** `YYYY-MM-DD` of a local Date. */
export const isoDay = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Calendar (.ics) download for an order; uses the UTC instants the API returns. */
export function downloadOrderIcs(o: ApiOrder) {
  if (!o.scheduledAt) return;
  const z = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
  const end = o.endsAt ?? new Date(new Date(o.scheduledAt).getTime() + (o.durationMinutes ?? 60) * 60_000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ServiceHub//EN", "BEGIN:VEVENT",
    `UID:${o.number}@servicehub`, `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(o.scheduledAt)}`, `DTEND:${z(end)}`,
    `SUMMARY:${o.service.title} (${o.provider.name})`.replace(/[\r\n]+/g, " "),
    `LOCATION:${addressLine(o.address)}`.replace(/[\r\n]+/g, " "), `DESCRIPTION:Order ${o.number}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${o.number}.ics`; a.click();
  URL.revokeObjectURL(url);
}
