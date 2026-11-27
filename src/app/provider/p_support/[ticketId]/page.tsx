import TicketThread from "../_components/TicketThread";
import ProviderTicketLive from "../_components/TicketLive";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";

export const metadata = { title: "Support Ticket - ServiceHub" };

export default async function Page({ params }: { params: Promise<{ ticketId: string }> | { ticketId: string } }) {
  const { ticketId } = await params;
  const id = decodeURIComponent(ticketId);
  return USE_BACKEND_SUPPORT ? <ProviderTicketLive ticketId={id} /> : <TicketThread ticketId={id} />;
}
