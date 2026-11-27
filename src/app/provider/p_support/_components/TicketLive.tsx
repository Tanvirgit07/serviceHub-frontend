"use client";

import React from "react";
import { DashboardPage } from "@/components/customer/PageHeader";
import TicketThreadLive from "@/components/support/TicketThreadLive";

export default function ProviderTicketLive({ ticketId }: { ticketId: string }) {
  return <DashboardPage><TicketThreadLive ticketRef={ticketId} backHref="/provider/p_support" myRole="PROVIDER" /></DashboardPage>;
}
