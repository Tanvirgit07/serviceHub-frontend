import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/data/ordersData";
import type { TicketStatus } from "@/data/customerData";

const ORDER_MAP: Record<OrderStatus, { label: string; variant: "warning" | "info" | "success" | "danger" }> = {
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  COMPLETED: { label: "Completed", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_MAP[status];
  return (
    <Badge variant={s.variant}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {s.label}
    </Badge>
  );
}

const PAY_MAP = {
  PAID: { label: "Paid", variant: "success" },
  PENDING: { label: "Payment pending", variant: "warning" },
  REFUNDED: { label: "Refunded", variant: "muted" },
} as const;

export function PaymentStatusBadge({ status }: { status: "PAID" | "PENDING" | "REFUNDED" }) {
  const s = PAY_MAP[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

const TICKET_MAP: Record<TicketStatus, { label: string; variant: "warning" | "info" | "success" | "muted" }> = {
  OPEN: { label: "Open", variant: "warning" },
  IN_REVIEW: { label: "In review", variant: "info" },
  RESOLVED: { label: "Resolved", variant: "success" },
  CLOSED: { label: "Closed", variant: "muted" },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const s = TICKET_MAP[status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}
