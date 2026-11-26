import { OrderItem, getStoredOrders } from "@/data/ordersData";

const KEY = "servicehub_my_orders_v1";

/** Reschedule an order (dummy: edits localStorage record directly). */
export function rescheduleOrder(id: string, date: string, slot: string): boolean {
  const orders = getStoredOrders();
  const i = orders.findIndex((o) => o.id === id || o.orderNumber === id);
  if (i === -1) return false;
  orders[i].scheduledDate = date;
  orders[i].scheduledTimeSlot = slot;
  try {
    localStorage.setItem(KEY, JSON.stringify(orders));
  } catch {
    /* ignore */
  }
  return true;
}

export const isActiveOrder = (o: OrderItem) => o.status === "PENDING" || o.status === "CONFIRMED";

export const byScheduleAsc = (a: OrderItem, b: OrderItem) => a.scheduledDate.localeCompare(b.scheduledDate);

export function monthDay(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return {
    month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: d.getDate(),
    weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
  };
}

/** Download an .ics calendar file for an order. */
export function downloadIcs(o: OrderItem) {
  const [start] = o.scheduledTimeSlot.split(" - ");
  const m = start.match(/(\d+):(\d+)\s*(AM|PM)/i);
  let h = m ? parseInt(m[1], 10) % 12 : 9;
  if (m && m[3].toUpperCase() === "PM") h += 12;
  const mm = m ? m[2] : "00";
  const day = o.scheduledDate.replace(/-/g, "");
  const dt = `${day}T${String(h).padStart(2, "0")}${mm}00`;
  const end = `${day}T${String(Math.min(h + 2, 23)).padStart(2, "0")}${mm}00`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ServiceHub//EN", "BEGIN:VEVENT",
    `UID:${o.orderNumber}@servicehub`, `DTSTART:${dt}`, `DTEND:${end}`,
    `SUMMARY:${o.serviceTitle} (${o.provider.name})`,
    `LOCATION:${o.customer.address}`, `DESCRIPTION:Order ${o.orderNumber}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${o.orderNumber}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
