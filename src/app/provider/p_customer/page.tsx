import React from "react";
import ProviderCustomers from "./_components/ProviderCustomers";
import ProviderCustomersLive from "./_components/ProviderCustomersLive";
import { USE_BACKEND_ANALYTICS } from "@/lib/flags";

export const metadata = {
  title: "Customers - Provider Portal",
  description: "View and manage clients who booked your services.",
};

export default function ProviderCustomerPage() {
  return USE_BACKEND_ANALYTICS ? <ProviderCustomersLive /> : <ProviderCustomers />;
}
