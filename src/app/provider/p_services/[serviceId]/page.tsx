import React from "react";
import ServiceDetails from "../_components/ServiceDetails";
import ServiceDetailsLive from "../_components/live/ServiceDetailsLive";
import { USE_BACKEND_SERVICES } from "@/lib/flags";

export const metadata = {
  title: "Service Details - Provider Portal",
  description: "View and manage service performance, inclusions, and settings.",
};

export default function Page({ params }: { params: { serviceId: string } }) {
  return USE_BACKEND_SERVICES ? <ServiceDetailsLive serviceId={params.serviceId} /> : <ServiceDetails serviceId={params.serviceId} />;
}
