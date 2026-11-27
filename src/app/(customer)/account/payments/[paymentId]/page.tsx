import PaymentDetailLive from "../_components/PaymentDetailLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { notFound } from "next/navigation";

export const metadata = { title: "Payment - ServiceHub" };

export default function Page({ params }: { params: { paymentId: string } }) {
  if (!USE_BACKEND_PAYMENTS) notFound();
  return <PaymentDetailLive paymentId={decodeURIComponent(params.paymentId)} />;
}
