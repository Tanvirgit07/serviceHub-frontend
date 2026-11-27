"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";
import { reviewsApi, type ProviderQuery, type PublicQuery } from "./api";

export const reviewKeys = {
  all: ["reviews-live"] as const,
  service: (id: string, q: PublicQuery) => ["reviews-live", "service", id, q] as const,
  provider: (id: string, q: PublicQuery) => ["reviews-live", "provider", id, q] as const,
  mine: ["reviews-live", "mine"] as const,
  pending: ["reviews-live", "pending"] as const,
  providerList: (q: ProviderQuery) => ["reviews-live", "provider-list", q] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

/* Public lists are shown on the service / business pages, so they follow the same switch as the review feature. */
export const useServiceReviews = (id: string, q: PublicQuery) =>
  useQuery({ queryKey: reviewKeys.service(id, q), queryFn: () => reviewsApi.forService(id, q), enabled: USE_BACKEND_REVIEWS && !!id, placeholderData: keepPreviousData, staleTime: 30_000, retry: 1 });

export const useProviderReviews = (id: string, q: PublicQuery) =>
  useQuery({ queryKey: reviewKeys.provider(id, q), queryFn: () => reviewsApi.forProvider(id, q), enabled: USE_BACKEND_REVIEWS && !!id, placeholderData: keepPreviousData, staleTime: 30_000, retry: 1 });

export const useMyReviews = () => useQuery({ queryKey: reviewKeys.mine, queryFn: () => reviewsApi.mine(), enabled: USE_BACKEND_REVIEWS, retry: 1 });
export const useMyPendingReviews = () => useQuery({ queryKey: reviewKeys.pending, queryFn: () => reviewsApi.pending(), enabled: USE_BACKEND_REVIEWS, retry: 1 });

/** Any write changes the customer's lists and the ratings shown on public pages / catalogue cards. */
function useRefresh() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: reviewKeys.all }), qc.invalidateQueries({ queryKey: ["catalog"] }), qc.invalidateQueries({ queryKey: ["public-provider"] })]);
}

export function useReviewMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({ mutationFn: (v: { orderId: string; rating: number; text: string }) => reviewsApi.create(v.orderId, { rating: v.rating, text: v.text }), onSuccess: () => { toast.success("Thanks for your review!"); }, onError, onSettled: refresh }),
    update: useMutation({ mutationFn: (v: { id: string; rating: number; text: string }) => reviewsApi.update(v.id, { rating: v.rating, text: v.text }), onSuccess: () => toast.success("Review updated"), onError, onSettled: refresh }),
    remove: useMutation({ mutationFn: (id: string) => reviewsApi.remove(id), onSuccess: () => toast.success("Review deleted"), onError, onSettled: refresh }),
  };
}

export const useProviderReviewList = (q: ProviderQuery) =>
  useQuery({ queryKey: reviewKeys.providerList(q), queryFn: () => reviewsApi.providerList(q), enabled: USE_BACKEND_REVIEWS, placeholderData: keepPreviousData, retry: 1 });

export function useProviderReviewMutations() {
  const refresh = useRefresh();
  return {
    reply: useMutation({ mutationFn: (v: { id: string; text: string }) => reviewsApi.reply(v.id, v.text), onSuccess: () => toast.success("Reply published"), onError, onSettled: refresh }),
    removeReply: useMutation({ mutationFn: (id: string) => reviewsApi.removeReply(id), onSuccess: () => toast.success("Reply removed"), onError, onSettled: refresh }),
    report: useMutation({ mutationFn: (v: { id: string; reason: string }) => reviewsApi.report(v.id, v.reason), onSuccess: () => toast.success("Review reported to ServiceHub for moderation"), onError, onSettled: refresh }),
  };
}
