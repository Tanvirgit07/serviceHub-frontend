import { Suspense } from "react";
import ConfirmationView from "./ConfirmationView";
import ConfirmationViewLive from "./ConfirmationViewLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Request submitted - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}>{USE_BACKEND_ORDERS ? <ConfirmationViewLive /> : <ConfirmationView />}</Suspense>;
}
