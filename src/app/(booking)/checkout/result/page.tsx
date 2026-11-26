import { Suspense } from "react";
import ResultView from "./ResultView";

export const metadata = { title: "Payment result - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}><ResultView /></Suspense>;
}
