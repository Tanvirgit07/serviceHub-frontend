import React from "react";
import POrderDetails from "../_components/POrderDetails";
import POrderDetailsLive from "../_components/live/POrderDetailsLive";
import { USE_BACKEND_ORDERS } from "@/lib/flags";

export const metadata = {
  title: "Booking Details - Provider Portal",
  description: "View customer details, appointment schedule, and manage order execution status",
};

export default function Page({ params }: { params: { orderId: string } }) {
  return USE_BACKEND_ORDERS ? <POrderDetailsLive orderId={params.orderId} /> : <POrderDetails orderId={params.orderId} />;
}
