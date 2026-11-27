"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_SERVICES } from "@/lib/flags";
import {
  providerServicesApi, type OwnerService, type ProviderServicesPage, type ProviderServicesQuery,
} from "../api/provider.api";

export const providerServiceKeys = {
  all: ["provider-services"] as const,
  lists: () => [...providerServiceKeys.all, "list"] as const,
  list: (q: ProviderServicesQuery) => [...providerServiceKeys.lists(), q] as const,
  detail: (id: string) => [...providerServiceKeys.all, "detail", id] as const,
};

const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useProviderServices = (q: ProviderServicesQuery) =>
  useQuery({ queryKey: providerServiceKeys.list(q), queryFn: () => providerServicesApi.list(q), enabled: USE_BACKEND_SERVICES, placeholderData: keepPreviousData, retry: 1 });

export const useProviderService = (id: string) =>
  useQuery({ queryKey: providerServiceKeys.detail(id), queryFn: () => providerServicesApi.get(id), enabled: USE_BACKEND_SERVICES && Boolean(id), retry: 1 });

/** Refresh every list + (optionally) one detail after a change. */
function useRefresh() {
  const qc = useQueryClient();
  return (service?: OwnerService | string) => {
    const id = typeof service === "string" ? service : service?.id;
    if (typeof service === "object" && service) qc.setQueryData(providerServiceKeys.detail(service.id), service);
    qc.invalidateQueries({ queryKey: providerServiceKeys.lists() });
    if (id) qc.invalidateQueries({ queryKey: providerServiceKeys.detail(id) });
  };
}

/** Plain (silent) mutations — the form orchestrates create → upload photos itself and shows its own messages. */
export function useServiceWrites() {
  const refresh = useRefresh();
  return {
    create: useMutation({ mutationFn: providerServicesApi.create, onSuccess: (s) => refresh(s) }),
    update: useMutation({ mutationFn: (v: { id: string; data: Parameters<typeof providerServicesApi.update>[1] }) => providerServicesApi.update(v.id, v.data), onSuccess: (s) => refresh(s) }),
    submit: useMutation({ mutationFn: providerServicesApi.submit, onSuccess: (s) => refresh(s) }),
    upload: useMutation({ mutationFn: (v: { id: string; files: File[] }) => providerServicesApi.uploadImages(v.id, v.files), onSuccess: (s) => refresh(s) }),
    reorder: useMutation({ mutationFn: (v: { id: string; imageIds: string[] }) => providerServicesApi.reorderImages(v.id, v.imageIds), onSuccess: (s) => refresh(s) }),
    removeImage: useMutation({ mutationFn: (v: { id: string; imageId: string }) => providerServicesApi.removeImage(v.id, v.imageId), onSuccess: (s) => refresh(s) }),
  };
}

export function useSubmitForReview() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: providerServicesApi.submit,
    onSuccess: (s) => { refresh(s); toast.success("Sent for review. We will let you know once it is checked."); },
    onError,
  });
}

/** Optimistic switch: flips instantly in every cached list/detail and rolls back with a message on error. */
export function useSetAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; availability: boolean }) => providerServicesApi.setAvailability(v.id, v.availability),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: providerServiceKeys.all });
      const lists = qc.getQueriesData<ProviderServicesPage>({ queryKey: providerServiceKeys.lists() });
      const detail = qc.getQueryData<OwnerService>(providerServiceKeys.detail(v.id));
      qc.setQueriesData<ProviderServicesPage>({ queryKey: providerServiceKeys.lists() }, (page) =>
        page ? { ...page, items: page.items.map((s) => (s.id === v.id ? { ...s, availability: v.availability } : s)) } : page);
      if (detail) qc.setQueryData(providerServiceKeys.detail(v.id), { ...detail, availability: v.availability });
      return { lists, detail };
    },
    onError: (e: Error, v, ctx) => {
      ctx?.lists.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.detail) qc.setQueryData(providerServiceKeys.detail(v.id), ctx.detail);
      onError(e);
    },
    onSuccess: (_s, v) => toast.success(v.availability ? "Service is now open for bookings" : "Service paused. Customers cannot book it for now"),
    onSettled: (_d, _e, v) => { qc.invalidateQueries({ queryKey: providerServiceKeys.lists() }); qc.invalidateQueries({ queryKey: providerServiceKeys.detail(v.id) }); },
  });
}

/** No toast on error: the confirm dialog shows the server message (e.g. 409 "has open orders") inline. */
export function useDeleteProviderService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: providerServicesApi.remove,
    onSuccess: (_r, id) => {
      qc.removeQueries({ queryKey: providerServiceKeys.detail(id) });
      qc.invalidateQueries({ queryKey: providerServiceKeys.lists() });
      toast.success("Service deleted");
    },
  });
}
