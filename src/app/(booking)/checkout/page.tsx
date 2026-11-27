import { Suspense } from "react";
import CheckoutView from "./CheckoutView";
import CheckoutViewLive from "./CheckoutViewLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";

export const metadata = { title: "Payment - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}>{USE_BACKEND_PAYMENTS ? <CheckoutViewLive /> : <CheckoutView />}</Suspense>;
}
