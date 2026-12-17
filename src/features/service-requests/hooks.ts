"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { serviceRequestsApi, type CreateServiceRequestInput } from "./api";

export const serviceRequestKeys = {
  all: ["service-requests"] as const,
  mine: (status?: string) => ["service-requests", "mine", status ?? "ALL"] as const,
  provider: (q: { search?: string; area?: string }) => ["service-requests", "provider", q] as const,
};

const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useMyServiceRequests = (status?: string) =>
  useQuery({
    queryKey: serviceRequestKeys.mine(status),
    queryFn: () => serviceRequestsApi.listMine({ status: status && status !== "ALL" ? status : undefined, limit: 50 }),
    retry: 1,
  });

export const useCreateServiceRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateServiceRequestInput) => serviceRequestsApi.create(data),
    onSuccess: () => {
      toast.success("Service request posted! Verified providers can now send you offers.");
      qc.invalidateQueries({ queryKey: serviceRequestKeys.all });
    },
    onError,
  });
};

export const useCancelServiceRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => serviceRequestsApi.cancel(id),
    onSuccess: () => {
      toast.success("Service request cancelled");
      qc.invalidateQueries({ queryKey: serviceRequestKeys.all });
    },
    onError,
  });
};

export const useAcceptServiceOffer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      requestId: string;
      offerId: string;
      addressId: string;
      scheduledAt: string;
      paymentMethod: "CARD" | "BKASH" | "NAGAD" | "CASH";
      notes?: string;
    }) =>
      serviceRequestsApi.acceptOffer(v.requestId, {
        offerId: v.offerId,
        addressId: v.addressId,
        scheduledAt: v.scheduledAt,
        paymentMethod: v.paymentMethod,
        notes: v.notes,
      }),
    onSuccess: (res) => {
      toast.success(`Offer accepted! Order ${res.orderNumber} created.`);
      qc.invalidateQueries({ queryKey: serviceRequestKeys.all });
    },
    onError,
  });
};

export const useProviderServiceRequests = (q: { search?: string; area?: string }) =>
  useQuery({
    queryKey: serviceRequestKeys.provider(q),
    queryFn: () => serviceRequestsApi.listForProvider({ search: q.search || undefined, area: q.area || undefined, limit: 50 }),
    retry: 1,
  });

export const useSendServiceOffer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { requestId: string; price: number; durationMinutes: number; message: string }) =>
      serviceRequestsApi.sendOffer(v.requestId, { price: v.price, durationMinutes: v.durationMinutes, message: v.message }),
    onSuccess: () => {
      toast.success("Offer sent to customer!");
      qc.invalidateQueries({ queryKey: serviceRequestKeys.all });
    },
    onError,
  });
};
