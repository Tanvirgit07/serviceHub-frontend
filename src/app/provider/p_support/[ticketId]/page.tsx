import TicketThread from "../_components/TicketThread";

export const metadata = { title: "Support Ticket - ServiceHub" };

export default async function Page({ params }: { params: Promise<{ ticketId: string }> | { ticketId: string } }) {
  const { ticketId } = await params;
  return <TicketThread ticketId={decodeURIComponent(ticketId)} />;
}
