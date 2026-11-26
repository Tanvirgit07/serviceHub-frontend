import ReviewStep from "./ReviewStep";

export const metadata = { title: "Review booking - ServiceHub" };

export default function Page({ params }: { params: { serviceId: string } }) {
  return <ReviewStep serviceId={params.serviceId} />;
}
