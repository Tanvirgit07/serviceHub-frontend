import { Suspense } from "react";
import Messages from "./_components/Messages";

export const metadata = { title: "Messages - ServiceHub" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Messages />
    </Suspense>
  );
}
