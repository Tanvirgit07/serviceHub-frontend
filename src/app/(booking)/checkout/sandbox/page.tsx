import { Suspense } from "react";
import SandboxView from "./SandboxView";

export const metadata = { title: "Test payment gateway - ServiceHub", robots: { index: false } };

export default function Page() {
  return <Suspense fallback={null}><SandboxView /></Suspense>;
}
