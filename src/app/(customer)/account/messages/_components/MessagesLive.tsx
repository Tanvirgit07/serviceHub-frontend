"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import ChatLive from "@/components/notifications/ChatLive";

export default function MessagesLive() {
  const { data } = useSession();
  return (
    <AccountPage>
      <PageHeader title="Messages" description="Chat with your service providers about bookings and requirements." />
      {data?.user?.id && <ChatLive me={{ id: data.user.id, role: "CUSTOMER" }} height="h-[calc(100vh-12rem)]" />}
    </AccountPage>
  );
}
