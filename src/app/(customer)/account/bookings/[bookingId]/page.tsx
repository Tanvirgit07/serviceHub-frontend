import BookingDetails from "../_components/BookingDetails";

export const metadata = { title: "Booking Details - ServiceHub" };

export default function Page({ params }: { params: { bookingId: string } }) {
  return <BookingDetails bookingId={decodeURIComponent(params.bookingId)} />;
}
