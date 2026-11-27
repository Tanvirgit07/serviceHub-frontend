import DashboardOverview from "./_components/DashboardOverview";
import DashboardOverviewLive from "./_components/DashboardOverviewLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Dashboard - ServiceHub" };

export default function Page() {
  return USE_BACKEND_ORDERS ? <DashboardOverviewLive /> : <DashboardOverview />;
}
