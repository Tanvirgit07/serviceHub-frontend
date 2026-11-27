import type { DisputeStatus, TicketStatus } from "@/features/support/api";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Plain text typed in a textarea → the HTML the API stores (each blank-line separated block is a paragraph). */
export const textToHtml = (text: string) =>
  text.trim().split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`).join("");

export const TICKET_LABEL: Record<TicketStatus, string> = { OPEN: "Open", IN_REVIEW: "In review", RESOLVED: "Resolved", CLOSED: "Closed" };
export const TICKET_CHIP: Record<TicketStatus, string> = {
  OPEN: "bg-amber-500/10 text-amber-600", IN_REVIEW: "bg-sky-500/10 text-sky-600", RESOLVED: "bg-emerald-500/10 text-emerald-600", CLOSED: "bg-muted text-muted-foreground",
};
export const DISPUTE_LABEL: Record<DisputeStatus, string> = { OPEN: "Open", UNDER_REVIEW: "Under review", ESCALATED: "Escalated", RESOLVED: "Resolved" };
export const DISPUTE_CHIP: Record<DisputeStatus, string> = {
  OPEN: "bg-amber-500/10 text-amber-600", UNDER_REVIEW: "bg-sky-500/10 text-sky-600", ESCALATED: "bg-rose-500/10 text-rose-600", RESOLVED: "bg-emerald-500/10 text-emerald-600",
};
export const RESOLUTION_LABEL = { REFUND: "Full refund", PARTIAL_REFUND: "Partial refund", DISMISS: "No refund" } as const;

export const when = (iso: string) => new Date(iso).toLocaleString("en", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
export const day = (iso: string) => new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
