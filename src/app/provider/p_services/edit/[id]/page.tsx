import React from "react";
import EditService from "../../_components/EditService";
import EditServiceLive from "../../_components/live/EditServiceLive";
import { USE_BACKEND_SERVICES } from "@/lib/flags";

export const metadata = {
  title: "Edit Service - Provider Portal",
  description: "Update rates, description, inclusions, and photos for your service listing",
};

export default function Page({ params }: { params: { id: string } }) {
  return USE_BACKEND_SERVICES ? <EditServiceLive serviceId={params.id} /> : <EditService serviceId={params.id} />;
}
