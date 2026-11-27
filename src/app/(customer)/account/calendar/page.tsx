import BookingCalendar from "./_components/BookingCalendar";
import BookingCalendarLive from "./_components/BookingCalendarLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Calendar - ServiceHub" };

export default function Page() {
  return USE_BACKEND_ORDERS ? <BookingCalendarLive /> : <BookingCalendar />;
}
