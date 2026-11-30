"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import { businessApi, type ApiBusinessSettings, type Business, type StaffInput } from "./api";

export const businessKeys = {
  business: ["business", "profile"] as const,
  settings: ["business", "settings"] as const,
  staff: ["business", "staff"] as const,
  payroll: ["business", "payroll"] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

/** `data` is `null` when the provider has not registered a business yet. */
export const useBusiness = () => useQuery({ queryKey: businessKeys.business, queryFn: businessApi.get, enabled: USE_BACKEND_BUSINESS, retry: 1 });

/** Saves (creates on first save) the business and puts the fresh copy in the cache. */
export function useSaveBusiness(opts: { silent?: boolean; message?: string } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: businessApi.save,
    onSuccess: (data: Business) => {
      qc.setQueryData(businessKeys.business, data);
      qc.invalidateQueries({ queryKey: businessKeys.settings });
      if (!opts.silent) toast.success(opts.message ?? "Business profile saved");
    },
    onError,
  });
}

export function useUploadImage(kind: "logo" | "cover") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File): Promise<unknown> => (kind === "logo" ? businessApi.uploadLogo(file) : businessApi.uploadCover(file)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: businessKeys.business }); toast.success(kind === "logo" ? "Logo updated" : "Cover photo updated"); },
    onError,
  });
}

export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: businessApi.uploadDocument,
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: businessKeys.business }); toast.success(r.message || "Document uploaded"); },
    onError,
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: businessApi.deleteDocument,
    onSuccess: () => { qc.invalidateQueries({ queryKey: businessKeys.business }); toast.success("Document removed"); },
    onError,
  });
}

/** Settings and staff need a registered business, so they wait for `hasBusiness`. */
export const useBusinessSettings = (hasBusiness: boolean) =>
  useQuery({ queryKey: businessKeys.settings, queryFn: businessApi.getSettings, enabled: USE_BACKEND_BUSINESS && hasBusiness, retry: 1 });

export function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ApiBusinessSettings) => businessApi.saveSettings(data),
    onSuccess: (data) => qc.setQueryData(businessKeys.settings, data),
    onError,
  });
}

export const useStaff = (hasBusiness: boolean) =>
  useQuery({ queryKey: businessKeys.staff, queryFn: businessApi.listStaff, enabled: USE_BACKEND_BUSINESS && hasBusiness, retry: 1 });

export function useStaffMutations() {
  const qc = useQueryClient();
  const refresh = () =>
    qc.invalidateQueries({ queryKey: [...businessKeys.staff] })
      .then(() => qc.invalidateQueries({ queryKey: [...businessKeys.payroll] }))
      .then(() => qc.invalidateQueries({ queryKey: businessKeys.business }));
  return {
    create: useMutation({ mutationFn: (d: StaffInput) => businessApi.createStaff(d), onSuccess: () => { refresh(); toast.success("Staff member added"); }, onError }),
    update: useMutation({ mutationFn: ({ id, data }: { id: string; data: Partial<StaffInput>; message?: string }) => businessApi.updateStaff(id, data), onSuccess: (_r, v) => { refresh(); toast.success(v.message ?? "Staff member updated"); }, onError }),
    remove: useMutation({ mutationFn: (id: string) => businessApi.deleteStaff(id), onSuccess: () => { refresh(); toast.success("Staff member removed"); }, onError }),
    sendInvite: useMutation({ mutationFn: (id: string) => businessApi.sendStaffInvite(id), onSuccess: () => { refresh(); }, onError }),
    recordPayout: useMutation({
      mutationFn: ({ id, data }: { id: string; data: { mode: "SETTLE_EARNINGS" | "SALARY" | "BONUS"; amount?: number; note?: string } }) =>
        businessApi.recordStaffPayout(id, data),
      onSuccess: () => { refresh(); toast.success("Payout recorded"); },
      onError,
    }),
  };
}
