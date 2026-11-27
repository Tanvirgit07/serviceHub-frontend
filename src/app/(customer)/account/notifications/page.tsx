import Notifications from "./_components/Notifications";
import NotificationsLive from "./_components/NotificationsLive";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";

export const metadata = { title: "Notifications - ServiceHub" };

export default function Page() {
  return USE_BACKEND_NOTIFICATIONS ? <NotificationsLive /> : <Notifications />;
}
