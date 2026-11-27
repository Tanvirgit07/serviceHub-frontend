import { Suspense } from "react";
import ResultView from "./ResultView";
import ResultViewLive from "./ResultViewLive";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";

export const metadata = { title: "Payment result - ServiceHub" };

export default function Page() {
  return <Suspense fallback={null}>{USE_BACKEND_PAYMENTS ? <ResultViewLive /> : <ResultView />}</Suspense>;
}
