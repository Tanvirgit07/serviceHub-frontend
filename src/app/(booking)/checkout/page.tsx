import { Suspense } from "react";
import CheckoutView from "./CheckoutView";

export const metadata = { title: "Payment - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}><CheckoutView /></Suspense>;
}
