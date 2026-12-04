"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { providerPaymentsApi } from "./api";

export function useStripeConnect(enabled = true) {
  const statusQ = useQuery({
    queryKey: ["provider", "stripe-connect"],
    queryFn: providerPaymentsApi.stripeStatus,
    enabled,
    retry: 1,
  });

  const connectMut = useMutation({
    mutationFn: providerPaymentsApi.stripeConnect,
    onSuccess: (r) => {
      window.location.href = r.url;
    },
    onError: (e: Error) => toast.error(e.message || "Could not start Stripe onboarding"),
  });

  const dashboardMut = useMutation({
    mutationFn: providerPaymentsApi.stripeDashboard,
    onSuccess: (r) => {
      window.open(r.url, "_blank", "noopener,noreferrer");
    },
    onError: (e: Error) => toast.error(e.message || "Could not open Stripe dashboard"),
  });

  return { statusQ, connectMut, dashboardMut };
}
