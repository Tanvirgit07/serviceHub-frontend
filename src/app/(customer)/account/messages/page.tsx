import { Suspense } from "react";
import Messages from "./_components/Messages";
import MessagesLive from "./_components/MessagesLive";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";

export const metadata = { title: "Messages - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      {USE_BACKEND_NOTIFICATIONS ? <MessagesLive /> : <Messages />}
    </Suspense>
  );
}
