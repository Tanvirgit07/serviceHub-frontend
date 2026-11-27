"use client";

import React, { useState } from "react";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import NotificationListLive from "@/components/notifications/NotificationListLive";

export default function NotificationsLive() {
  const [unread, setUnread] = useState(0);
  return (
    <AccountPage>
      <PageHeader title="Notifications" description={unread ? `You have ${unread} unread notification${unread > 1 ? "s" : ""}.` : "You're all caught up."} />
      <NotificationListLive onUnread={setUnread} />
    </AccountPage>
  );
}
