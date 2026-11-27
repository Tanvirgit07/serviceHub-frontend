import Transactions from "./_components/Transactions";
import TransactionsLive from "./_components/live/TransactionsLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";

export const metadata = {
  title: "Transactions - Provider Portal",
  description: "Full financial ledger of payments, fees, refunds and payouts.",
};

export default function TransactionsPage() {
  return USE_BACKEND_PAYMENTS ? <TransactionsLive /> : <Transactions />;
}
