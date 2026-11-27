import TicketDetails from "./_components/TicketDetails";
import TicketLive from "./_components/TicketLive";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";

export const metadata = { title: "Ticket Details - ServiceHub" };

export default function Page({ params }: { params: { ticketId: string } }) {
  return USE_BACKEND_SUPPORT ? <TicketLive ticketId={params.ticketId} /> : <TicketDetails ticketId={params.ticketId} />;
}
