import ProviderCalendar from "./_components/ProviderCalendar";
import ProviderCalendarLive from "./_components/live/ProviderCalendarLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = {
  title: "Booking Calendar - ServiceHub",
  description: "See your schedule, manage bookings and block out unavailable dates.",
};

export default function Page() {
  return USE_BACKEND_ORDERS ? <ProviderCalendarLive /> : <ProviderCalendar />;
}
