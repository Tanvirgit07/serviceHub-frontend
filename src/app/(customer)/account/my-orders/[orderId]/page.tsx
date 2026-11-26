import OrderDetails from "../_components/OrderDetails";

export const metadata = { title: "Order Details - ServiceHub" };

export default function Page({ params }: { params: { orderId: string } }) {
  return <OrderDetails orderId={decodeURIComponent(params.orderId)} />;
}
