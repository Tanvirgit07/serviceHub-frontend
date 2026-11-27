import Analytics from "./_components/Analytics";
import AnalyticsLive from "./_components/AnalyticsLive";
import { USE_BACKEND_ANALYTICS } from "@/lib/flags";

export const metadata = {
  title: "Analytics - Provider Portal",
  description: "Understand traffic, conversion and booking patterns for your business.",
};

export default function AnalyticsPage() {
  return USE_BACKEND_ANALYTICS ? <AnalyticsLive /> : <Analytics />;
}
