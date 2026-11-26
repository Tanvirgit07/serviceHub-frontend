import { Suspense } from "react";
import ConfirmationView from "./ConfirmationView";

export const metadata = { title: "Request submitted - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}><ConfirmationView /></Suspense>;
}
