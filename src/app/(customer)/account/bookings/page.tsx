import MyBookings from "./_components/MyBookings";
import MyBookingsLive from "./_components/MyBookingsLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "My Bookings - ServiceHub" };

export default function Page() {
  return USE_BACKEND_ORDERS ? <MyBookingsLive /> : <MyBookings />;
}
