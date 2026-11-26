import { Suspense } from "react";
import NewTicketForm from "./_components/NewTicketForm";

export const metadata = { title: "New Support Ticket - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <NewTicketForm />
    </Suspense>
  );
}
