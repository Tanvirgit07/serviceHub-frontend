"use client";

import React from "react";
import { AccountPage } from "@/components/customer/PageHeader";
import DisputeThreadLive from "@/components/support/DisputeThreadLive";

export default function DisputeLive({ disputeId }: { disputeId: string }) {
  return <AccountPage><DisputeThreadLive disputeRef={disputeId} backHref="/account/support" myRole="CUSTOMER" /></AccountPage>;
}
