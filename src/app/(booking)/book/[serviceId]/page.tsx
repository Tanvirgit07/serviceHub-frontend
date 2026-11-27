import BookingForm from "./_components/BookingForm";
import BookingFormLive from "./_components/BookingFormLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Booking details - ServiceHub" };

export default function Page({ params }: { params: { serviceId: string } }) {
  return USE_BACKEND_ORDERS ? <BookingFormLive serviceId={params.serviceId} /> : <BookingForm serviceId={params.serviceId} />;
}
