import React from "react";
import ServiceDetails from "../_components/ServiceDetails";
import ServiceDetailsLive from "../_components/ServiceDetailsLive";
import { USE_BACKEND_CATALOG } from "@/lib/flags";

export const metadata = {
  title: "Service Details - ServiceHub",
  description: "View service details, pricing, provider information, and book instantly",
};

export default function ServiceDetailsPageRoute() {
  return USE_BACKEND_CATALOG ? <ServiceDetailsLive /> : <ServiceDetails />;
}
