import { notFound } from "next/navigation";
import BillingLive from "./_components/BillingLive";
import { USE_BACKEND_SUBSCRIPTIONS } from "@/lib/flags";

export const metadata = { title: "Plan & Billing - Provider Portal", description: "Your plan, usage and invoices." };

export default function Page() {
  if (!USE_BACKEND_SUBSCRIPTIONS) notFound();
  return <BillingLive />;
}
