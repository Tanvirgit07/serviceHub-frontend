"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";
import { supportApi, type DisputeReason, type NewTicket, type TicketQuery } from "./api";

export const supportKeys = {
  all: ["support-live"] as const,
  tickets: (q: TicketQuery) => ["support-live", "tickets", q] as const,
  ticket: (ref: string) => ["support-live", "ticket", ref] as const,
  disputes: ["support-live", "disputes"] as const,
  dispute: (ref: string) => ["support-live", "dispute", ref] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useMyTickets = (q: TicketQuery) =>
  useQuery({ queryKey: supportKeys.tickets(q), queryFn: () => supportApi.tickets(q), enabled: USE_BACKEND_SUPPORT, placeholderData: keepPreviousData, staleTime: 15_000, retry: 1 });
export const useTicket = (ref: string) =>
  useQuery({ queryKey: supportKeys.ticket(ref), queryFn: () => supportApi.ticket(ref), enabled: USE_BACKEND_SUPPORT && !!ref, refetchInterval: 30_000, retry: (n, e) => (e as { status?: number }).status !== 404 && n < 1 });
export const useMyDisputes = () => useQuery({ queryKey: supportKeys.disputes, queryFn: () => supportApi.disputes(), enabled: USE_BACKEND_SUPPORT, staleTime: 15_000, retry: 1 });
export const useDispute = (ref: string) =>
  useQuery({ queryKey: supportKeys.dispute(ref), queryFn: () => supportApi.dispute(ref), enabled: USE_BACKEND_SUPPORT && !!ref, refetchInterval: 30_000, retry: (n, e) => (e as { status?: number }).status !== 404 && n < 1 });

export function useSupportMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: supportKeys.all });
  return {
    create: useMutation({ mutationFn: (d: NewTicket) => supportApi.create(d), onSuccess: (t) => toast.success(`Ticket ${t.number} submitted`), onError, onSettled: refresh }),
    reply: useMutation({ mutationFn: (v: { ref: string; body: string; attachments?: { url: string; name: string }[] }) => supportApi.reply(v.ref, { body: v.body, attachments: v.attachments }), onError, onSettled: refresh }),
    close: useMutation({ mutationFn: (v: { ref: string; csat?: number }) => supportApi.close(v.ref, v.csat), onSuccess: () => toast.success("Ticket closed"), onError, onSettled: refresh }),
    openDispute: useMutation({ mutationFn: (v: { orderId: string; reason: DisputeReason; description: string }) => supportApi.openDispute(v.orderId, { reason: v.reason, description: v.description }), onSuccess: (d) => toast.success(`Dispute ${d.number} opened`), onError, onSettled: refresh }),
    disputeMessage: useMutation({ mutationFn: (v: { ref: string; body: string }) => supportApi.disputeMessage(v.ref, v.body), onError, onSettled: refresh }),
    evidence: useMutation({ mutationFn: (v: { ref: string; file: File }) => supportApi.evidence(v.ref, v.file), onSuccess: () => toast.success("File added"), onError, onSettled: refresh }),
  };
}
