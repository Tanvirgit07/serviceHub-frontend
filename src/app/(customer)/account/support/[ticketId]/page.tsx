import TicketDetails from "./_components/TicketDetails";

export const metadata = { title: "Ticket Details - ServiceHub" };

export default function Page({ params }: { params: { ticketId: string } }) {
  return <TicketDetails ticketId={params.ticketId} />;
}
