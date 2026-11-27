import OrderDetails from "../_components/OrderDetails";
import OrderDetailsLive from "../_components/OrderDetailsLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = { title: "Order Details - ServiceHub" };

export default function Page({ params }: { params: { orderId: string } }) {
  const id = decodeURIComponent(params.orderId);
  return USE_BACKEND_ORDERS ? <OrderDetailsLive orderId={id} /> : <OrderDetails orderId={id} />;
}
