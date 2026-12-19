"use client";

import React, { useState } from "react";
import NotificationListLive from "@/components/notifications/NotificationListLive";

export default function ProviderNotificationsLive() {
  const [unread, setUnread] = useState(0);
  return (
    <div className="p-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unread
              ? `You have ${unread} unread ${unread === 1 ? "notification" : "notifications"}.`
              : "You are all caught up."}
          </p>
        </div>
        <NotificationListLive onUnread={setUnread} />
      </div>
    </div>
  );
}
