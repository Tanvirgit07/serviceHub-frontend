import React from "react";
import CustomerShell from "@/components/customer/CustomerShell";

export const metadata = {
  title: "My Account - ServiceHub",
  description: "Manage your orders, bookings, favorites, messages and account settings.",
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <CustomerShell>{children}</CustomerShell>;
}
