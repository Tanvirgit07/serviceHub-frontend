import React, { Suspense } from "react";
import Messages from "./_components/Messages";

export const metadata = {
  title: "Messages - Provider Portal",
  description: "Chat with customers about their bookings.",
};

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <Messages />
    </Suspense>
  );
}
