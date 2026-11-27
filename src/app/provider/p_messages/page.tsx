import React, { Suspense } from "react";
import Messages from "./_components/Messages";
import MessagesLive from "./_components/MessagesLive";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";

export const metadata = {
  title: "Messages - Provider Portal",
  description: "Chat with customers about their bookings.",
};

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      {USE_BACKEND_NOTIFICATIONS ? <MessagesLive /> : <Messages />}
    </Suspense>
  );
}
