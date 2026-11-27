import ProviderNotifications from "./_components/ProviderNotifications";
import ProviderNotificationsLive from "./_components/ProviderNotificationsLive";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";

export const metadata = {
  title: "Notifications - ServiceHub",
  description: "Orders, payments, reviews and system updates.",
};

export default function Page() {
  return USE_BACKEND_NOTIFICATIONS ? <ProviderNotificationsLive /> : <ProviderNotifications />;
}
