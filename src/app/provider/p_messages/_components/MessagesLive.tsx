"use client";

import React from "react";
import { useSession } from "next-auth/react";
import ChatLive from "@/components/notifications/ChatLive";

export default function ProviderMessagesLive() {
  const { data } = useSession();
  return (
    <div className="p-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">Chat with customers about their bookings.</p>
        </div>
        {data?.user?.id && <ChatLive me={{ id: data.user.id, role: "PROVIDER" }} height="h-[calc(100vh-17rem)]" />}
      </div>
    </div>
  );
}
