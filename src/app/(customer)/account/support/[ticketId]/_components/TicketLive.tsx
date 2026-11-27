"use client";

import React from "react";
import { AccountPage } from "@/components/customer/PageHeader";
import TicketThreadLive from "@/components/support/TicketThreadLive";

export default function TicketLive({ ticketId }: { ticketId: string }) {
  return <AccountPage><TicketThreadLive ticketRef={decodeURIComponent(ticketId)} backHref="/account/support" myRole="CUSTOMER" /></AccountPage>;
}
