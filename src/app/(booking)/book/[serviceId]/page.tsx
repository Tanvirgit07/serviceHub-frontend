import BookingForm from "./_components/BookingForm";

export const metadata = { title: "Booking details - ServiceHub" };

export default function Page({ params }: { params: { serviceId: string } }) {
  return <BookingForm serviceId={params.serviceId} />;
}
