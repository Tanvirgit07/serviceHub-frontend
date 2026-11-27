import CrmView from "./_components/CrmView";
import CrmLive from "./_components/CrmLive";
import { USE_BACKEND_ANALYTICS } from "@/lib/flags";

export const metadata = {
  title: "CRM - Provider Portal",
  description: "Segment customers, keep private notes and schedule follow-ups.",
};

export default function CrmPage() {
  return USE_BACKEND_ANALYTICS ? <CrmLive /> : <CrmView />;
}
