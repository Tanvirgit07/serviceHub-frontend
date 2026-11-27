import { Suspense } from "react";
import NewTicketForm from "./_components/NewTicketForm";
import NewTicketLive from "./_components/NewTicketLive";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";

export const metadata = { title: "New Support Ticket - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      {USE_BACKEND_SUPPORT ? <NewTicketLive /> : <NewTicketForm />}
    </Suspense>
  );
}
