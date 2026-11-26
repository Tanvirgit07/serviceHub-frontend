import React, { Suspense } from "react";
import ResetPasswordForm from "./_components/ResetPasswordForm";

export const metadata = {
  title: "Reset Password - ServiceHub",
  description: "Choose a new password for your ServiceHub account",
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="h-72 w-full animate-pulse rounded-2xl bg-muted" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
