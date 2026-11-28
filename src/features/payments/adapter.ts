import type { ApiOrder } from "@/features/orders/api";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import type { ApiPayment, PaymentStatus, RefundStatus } from "./api";
import { toast } from "sonner";
import { statusOf } from "./api";

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING: "Pending", PAID: "Paid", FAILED: "Failed", PARTIALLY_REFUNDED: "Partially refunded", REFUNDED: "Refunded",
};
export const PAYMENT_STATUS_VARIANT: Record<PaymentStatus, "warning" | "success" | "danger" | "info" | "muted"> = {
  PENDING: "warning", PAID: "success", FAILED: "danger", PARTIALLY_REFUNDED: "info", REFUNDED: "muted",
};
export const REFUND_STATUS_LABEL: Record<RefundStatus, string> = {
  REQUESTED: "Waiting for review", APPROVED: "Approved", REJECTED: "Rejected", PROCESSED: "Refunded",
};
export const REFUND_STATUS_VARIANT: Record<RefundStatus, "warning" | "success" | "danger" | "info"> = {
  REQUESTED: "warning", APPROVED: "info", REJECTED: "danger", PROCESSED: "success",
};

/** Order-level payment badge (order.paymentStatus). */
export const ORDER_PAY_LABEL: Record<ApiOrder["paymentStatus"], string> = {
  UNPAID: "Unpaid", PENDING: "Payment pending", PAID: "Paid", FAILED: "Payment failed", REFUNDED: "Refunded",
};
export const ORDER_PAY_VARIANT: Record<ApiOrder["paymentStatus"], "warning" | "success" | "danger" | "muted"> = {
  UNPAID: "muted", PENDING: "warning", PAID: "success", FAILED: "danger", REFUNDED: "muted",
};

/** Whether a "Pay" button makes sense for the order (server still decides — 409 explains why not). */
export const canPayOrder = (o: Pick<ApiOrder, "status" | "paymentStatus">): boolean =>
  ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED"].includes(o.status) && ["UNPAID", "FAILED", "PENDING"].includes(o.paymentStatus);

export const checkoutHref = (orderId: string) => `/checkout?order=${encodeURIComponent(orderId)}`;
export const methodLabel = (m: ApiPayment["method"]) => PAYMENT_LABEL[m];
/** What to show as "Method": how the customer really paid (bKash, Visa card …) when the gateway told us, else the generic method. */
export const paidWithText = (p: { method: ApiPayment["method"]; channel?: string | null }) => p.channel || PAYMENT_LABEL[p.method];

/** Plain text → safe HTML paragraphs for the refund reason the API stores as HTML. */
export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export const textToHtml = (s: string) => s.trim().split(/\n{2,}/).map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
/** Stored refund reasons are sanitized HTML; show them as plain text. */
export const htmlToText = (h: string) => h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>\s*<p>/gi, "\n\n").replace(/<[^>]+>/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();

/** Friendly explanation for checkout/refund API errors (the server message is kept when it is specific). */
export function checkoutErrorText(e: unknown): string {
  const msg = (e as Error)?.message || "";
  switch (statusOf(e)) {
    case 409: return msg || "This order can't be paid right now.";
    case 502: return "The payment gateway is not responding. Nothing was charged — please try again in a moment.";
    case 503: return msg || "ServiceHub is in maintenance mode. Payments are paused — please try again later.";
    default: return msg || "Could not start the payment";
  }
}

/** Fetch the receipt with the Bearer token and open it as a Blob URL in a new tab. */
export async function openReceipt(fetchHtml: () => Promise<string>) {
  // Open the tab synchronously (popup blockers), then point it at the blob once loaded.
  const win = window.open("", "_blank");
  try {
    const html = await fetchHtml();
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    if (win) win.location.href = url;
    else window.location.assign(url);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    win?.close();
    toast.error(statusOf(e) === 409 ? "The receipt is available once the payment is confirmed." : (e as Error).message || "Could not open the receipt");
  }
}
