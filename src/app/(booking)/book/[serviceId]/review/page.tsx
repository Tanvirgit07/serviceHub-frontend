import ReviewStep from "./ReviewStep";
import ReviewStepLive from "./ReviewStepLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Review booking - ServiceHub" };

export default function Page({ params }: { params: { serviceId: string } }) {
  return USE_BACKEND_ORDERS ? <ReviewStepLive serviceId={params.serviceId} /> : <ReviewStep serviceId={params.serviceId} />;
}
