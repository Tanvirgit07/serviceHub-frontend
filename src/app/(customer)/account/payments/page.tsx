import Link from "next/link";
import PaymentsLive from "./_components/PaymentsLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Button } from "@/components/ui/button";
import { CreditCard } from "lucide-react";

export const metadata = { title: "Payments - ServiceHub" };

export default function Page() {
  if (USE_BACKEND_PAYMENTS) return <PaymentsLive />;
  return (
    <AccountPage>
      <PageHeader title="Payments" description="Your payment history and refunds." />
      <EmptyState icon={CreditCard} title="Payment history isn't available yet" description="Payments for your orders appear here once online payments are enabled." action={<Button asChild><Link href="/account/my-orders">Go to my orders</Link></Button>} />
    </AccountPage>
  );
}
