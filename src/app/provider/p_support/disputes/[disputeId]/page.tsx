import ProviderDisputeLive from "./ProviderDisputeLive";

export const metadata = { title: "Dispute - ServiceHub" };

export default async function Page({ params }: { params: Promise<{ disputeId: string }> | { disputeId: string } }) {
  const { disputeId } = await params;
  return <ProviderDisputeLive disputeId={decodeURIComponent(disputeId)} />;
}
