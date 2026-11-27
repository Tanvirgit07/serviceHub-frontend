import Earnings from "./_components/Earnings";
import EarningsLive from "./_components/live/EarningsLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";

export const metadata = {
  title: "Earnings - Provider Portal",
  description: "Track your balance, earnings trends and top-performing services.",
};

export default function EarningsPage() {
  return USE_BACKEND_PAYMENTS ? <EarningsLive /> : <Earnings />;
}
