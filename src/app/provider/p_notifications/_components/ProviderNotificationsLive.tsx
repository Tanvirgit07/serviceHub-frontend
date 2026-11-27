"use client";

import React, { useState } from "react";
import { DashboardPage } from "@/components/customer/PageHeader";
import NotificationListLive from "@/components/notifications/NotificationListLive";

export default function ProviderNotificationsLive() {
  const [unread, setUnread] = useState(0);
  return (
    <DashboardPage>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Notifications</h1>
        <p className="mt-1 text-sm text-muted-foreground">{unread ? `You have ${unread} unread ${unread === 1 ? "notification" : "notifications"}.` : "You are all caught up."}</p>
      </div>
      <NotificationListLive onUnread={setUnread} />
    </DashboardPage>
  );
}
