import DisputeLive from "./DisputeLive";

export const metadata = { title: "Dispute - ServiceHub" };

export default async function Page({ params }: { params: Promise<{ disputeId: string }> | { disputeId: string } }) {
  const { disputeId } = await params;
  return <DisputeLive disputeId={decodeURIComponent(disputeId)} />;
}
