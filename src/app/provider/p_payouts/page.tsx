import Payouts from "./_components/Payouts";
import PayoutsLive from "./_components/live/PayoutsLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";

export const metadata = {
  title: "Payouts - Provider Portal",
  description: "Request payouts, manage payout methods and your payout schedule.",
};

export default function PayoutsPage() {
  return USE_BACKEND_PAYMENTS ? <PayoutsLive /> : <Payouts />;
}
