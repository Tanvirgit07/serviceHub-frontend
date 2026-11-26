import { INITIAL_SERVICES } from "@/data/servicesData";
import { REF_DATE, addDays, lastMonths, monthLabel, seeded } from "./shared";

export type AnalyticsRange = "7d" | "30d" | "90d" | "12m";

export const RANGE_LABEL: Record<AnalyticsRange, string> = { "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days", "12m": "Last 12 months" };

export function getAnalytics(range: AnalyticsRange) {
  const rnd = seeded({ "7d": 7, "30d": 30, "90d": 90, "12m": 12 }[range] * 9973);
  const buckets: string[] = [];
  if (range === "12m") lastMonths(12).forEach((k) => buckets.push(monthLabel(k)));
  else if (range === "90d") for (let i = 12; i >= 0; i--) buckets.push(addDays(REF_DATE, -i * 7).slice(5).replace("-", "/"));
  else {
    const n = range === "7d" ? 7 : 30;
    for (let i = n - 1; i >= 0; i--) {
      const d = addDays(REF_DATE, -i);
      buckets.push(range === "7d" ? new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short" }) : d.slice(5).replace("-", "/"));
    }
  }
  const scale = { "7d": 1, "30d": 1, "90d": 7, "12m": 30 }[range];
  const trend = buckets.map((label, i) => {
    const views = Math.round((38 + i * 0.6 + rnd() * 26) * scale);
    const inquiries = Math.round(views * (0.22 + rnd() * 0.08));
    const bookings = Math.round(inquiries * (0.42 + rnd() * 0.12));
    return { label, views, inquiries, bookings };
  });
  const sum = (k: "views" | "inquiries" | "bookings") => trend.reduce((s, t) => s + t[k], 0);
  const views = sum("views");
  const inquiries = sum("inquiries");
  const bookings = sum("bookings");
  const completed = Math.round(bookings * 0.88);

  const weekday = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].map((label, i) => ({ label, bookings: Math.round((6 + (i === 0 ? 7 : i === 4 ? 5 : i === 6 ? -3 : 2) + rnd() * 5) * (scale > 1 ? scale / 1.5 : 1)) }));
  const hour = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map((h) => ({ label: `${h > 12 ? h - 12 : h}${h >= 12 ? "pm" : "am"}`, bookings: Math.round((3 + Math.exp(-Math.pow(h - 11, 2) / 18) * 12 + rnd() * 3) * (scale > 1 ? scale / 1.5 : 1)) }));

  const topServices = INITIAL_SERVICES.slice(0, 6).map((s, i) => {
    const v = Math.round((520 - i * 60 + rnd() * 80) * (scale > 1 ? scale / 2 : 1));
    const b = Math.round(v * (0.07 + rnd() * 0.04));
    return { id: s.id, title: s.title, views: v, bookings: b, conversion: Math.round((b / v) * 1000) / 10, revenue: b * s.price };
  }).sort((a, b) => b.revenue - a.revenue);

  const geoRaw = [["Banani", 28], ["Gulshan", 22], ["Dhanmondi", 17], ["Uttara", 13], ["Mirpur", 9], ["Bashundhara", 7], ["Other", 4]] as const;
  const geography = geoRaw.map(([area, pct]) => ({ area, pct }));

  const aov = Math.round(48 + rnd() * 9);
  return {
    trend,
    funnel: [
      { stage: "Profile & service views", value: views },
      { stage: "Customer inquiries", value: inquiries },
      { stage: "Bookings made", value: bookings },
      { stage: "Completed jobs", value: completed },
    ],
    weekday, hour, topServices, geography,
    kpis: {
      views, conversion: Math.round((bookings / views) * 1000) / 10, repeat: Math.round(31 + rnd() * 12), aov,
      viewsDelta: Math.round(rnd() * 18 + 2), conversionDelta: Math.round(rnd() * 6 + 1), repeatDelta: Math.round(rnd() * 8 - 2), aovDelta: Math.round(rnd() * 7 - 1),
    },
  };
}
