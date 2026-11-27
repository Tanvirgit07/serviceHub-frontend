import MyOrders from "./_components/MyOrders";
import MyOrdersLive from "./_components/MyOrdersLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "My Orders - ServiceHub" };

export default function Page() {
  return USE_BACKEND_ORDERS ? <MyOrdersLive /> : <MyOrders />;
}
