import BookingDetails from "../_components/BookingDetails";
import BookingDetailsLive from "../_components/BookingDetailsLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Booking Details - ServiceHub" };

export default function Page({ params }: { params: { bookingId: string } }) {
  const id = decodeURIComponent(params.bookingId);
  return USE_BACKEND_ORDERS ? <BookingDetailsLive bookingId={id} /> : <BookingDetails bookingId={id} />;
}
