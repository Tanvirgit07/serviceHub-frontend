"use client";

import React from "react";
import { useSession } from "next-auth/react";
import TeamChatLive from "@/components/notifications/TeamChatLive";

export default function StaffMessagesPage() {
  const { data } = useSession();

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Team Messages</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Chat directly with your provider about assigned jobs, schedules, and updates.
        </p>
      </div>
      {data?.user?.id && <TeamChatLive me={{ id: data.user.id, role: "STAFF" }} height="h-[calc(100vh-12.5rem)]" />}
    </div>
  );
}
