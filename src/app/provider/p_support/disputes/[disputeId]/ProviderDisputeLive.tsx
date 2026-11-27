"use client";

import React from "react";
import { DashboardPage } from "@/components/customer/PageHeader";
import DisputeThreadLive from "@/components/support/DisputeThreadLive";

export default function ProviderDisputeLive({ disputeId }: { disputeId: string }) {
  return <DashboardPage><DisputeThreadLive disputeRef={disputeId} backHref="/provider/p_support" myRole="PROVIDER" /></DashboardPage>;
}
