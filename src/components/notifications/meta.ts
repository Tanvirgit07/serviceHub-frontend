import { Bell, CalendarCheck, CreditCard, MessageCircle, RotateCcw, Sparkles, Star } from "lucide-react";
import type { NotificationType } from "@/features/notifications/api";

export const TYPE_META: Record<NotificationType, { icon: React.ElementType; tone: string; label: string }> = {
  BOOKING: { icon: CalendarCheck, tone: "bg-blue-500/10 text-blue-600", label: "Booking" },
  PAYMENT: { icon: CreditCard, tone: "bg-amber-500/10 text-amber-600", label: "Payment" },
  MESSAGE: { icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-600", label: "Message" },
  REVIEW: { icon: Star, tone: "bg-amber-500/10 text-amber-500", label: "Review" },
  REFUND: { icon: RotateCcw, tone: "bg-violet-500/10 text-violet-600", label: "Refund" },
  SYSTEM: { icon: Sparkles, tone: "bg-primary/10 text-primary", label: "System" },
};
export const FALLBACK_ICON = Bell;

/** "just now", "5 min ago", "3 h ago", "Mon 4 Nov" — short and readable in a list. */
export function timeAgo(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86_400) return `${Math.round(s / 3600)} h ago`;
  if (s < 7 * 86_400) return `${Math.round(s / 86_400)} d ago`;
  return new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });
}
export const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
