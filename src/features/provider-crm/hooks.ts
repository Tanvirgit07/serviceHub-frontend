"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_ANALYTICS } from "@/lib/flags";
import { crmApi, type CustomerQuery, type Range } from "./api";

export const crmKeys = { all: ["provider-crm"] as const, list: (q: CustomerQuery) => ["provider-crm", "list", q] as const, detail: (id: string) => ["provider-crm", "detail", id] as const, segments: ["provider-crm", "segments"] as const, due: ["provider-crm", "due"] as const, analytics: (r: Range) => ["provider-crm", "analytics", r] as const };
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useCustomers = (q: CustomerQuery) => useQuery({ queryKey: crmKeys.list(q), queryFn: () => crmApi.customers(q), enabled: USE_BACKEND_ANALYTICS, placeholderData: keepPreviousData, staleTime: 15_000, retry: 1 });
export const useCustomer = (id: string | null) => useQuery({ queryKey: crmKeys.detail(id ?? ""), queryFn: () => crmApi.customer(id as string), enabled: USE_BACKEND_ANALYTICS && !!id, staleTime: 0, retry: 1 });
export const useSegments = () => useQuery({ queryKey: crmKeys.segments, queryFn: crmApi.segments, enabled: USE_BACKEND_ANALYTICS, staleTime: 30_000, retry: 1 });
export const useDueFollowUps = () => useQuery({ queryKey: crmKeys.due, queryFn: crmApi.dueFollowUps, enabled: USE_BACKEND_ANALYTICS, staleTime: 15_000, retry: 1 });
export const useAnalytics = (range: Range) => useQuery({ queryKey: crmKeys.analytics(range), queryFn: () => crmApi.analytics(range), enabled: USE_BACKEND_ANALYTICS, placeholderData: keepPreviousData, staleTime: 60_000, retry: 1 });

export function useCrmActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: crmKeys.all });
  return {
    addNote: useMutation({ mutationFn: (v: { id: string; text: string }) => crmApi.addNote(v.id, v.text), onSuccess: () => toast.success("Note saved"), onError, onSettled: refresh }),
    deleteNote: useMutation({ mutationFn: (id: string) => crmApi.deleteNote(id), onSuccess: () => toast.success("Note deleted"), onError, onSettled: refresh }),
    addFollowUp: useMutation({ mutationFn: (v: { id: string; dueAt: string; note: string }) => crmApi.addFollowUp(v.id, { dueAt: v.dueAt, note: v.note }), onSuccess: () => toast.success("Follow-up scheduled"), onError, onSettled: refresh }),
    updateFollowUp: useMutation({ mutationFn: (v: { id: string; done?: boolean }) => crmApi.updateFollowUp(v.id, { done: v.done }), onError, onSettled: refresh }),
    deleteFollowUp: useMutation({ mutationFn: (id: string) => crmApi.deleteFollowUp(id), onError, onSettled: refresh }),
    setTags: useMutation({ mutationFn: (v: { id: string; tags: string[] }) => crmApi.setTags(v.id, v.tags), onError, onSettled: refresh }),
  };
}
