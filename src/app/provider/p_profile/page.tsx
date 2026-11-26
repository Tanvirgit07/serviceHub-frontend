import React from "react";
import PProfile from "./_components/PProfile";
import ProfileOverview from "./_components/ProfileOverview";

export const metadata = {
  title: "Business Profile - ServiceHub",
  description: "Manage your business profile, verification, service areas, operating hours, and payout settings.",
};

export default function ProviderProfilePage() {
  return (
    <>
      <ProfileOverview />
      <PProfile />
    </>
  );
}
