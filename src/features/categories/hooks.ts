"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CATEGORY_INFO, type CategoryInfo } from "@/data/customerData";
import { USE_BACKEND_CATEGORIES } from "@/lib/flags";
import { toCategoryInfo } from "./adapter";
import { categoriesApi, type ProviderCategory } from "./api";

const keys = { public: ["categories", "public"] as const, mine: ["categories", "mine"] as const, requests: ["categories", "requests"] as const };
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

/**
 * The category list every website component uses. Flag off → the built-in list (dummy mode).
 * Flag on → the real list; while it loads (or if the API is down) the built-in list keeps the page from flashing empty.
 */
export function useCategoryInfo(): CategoryInfo[] {
  const q = useQuery({
    queryKey: keys.public, queryFn: async () => (await categoriesApi.listPublic()).map(toCategoryInfo),
    enabled: USE_BACKEND_CATEGORIES, staleTime: 5 * 60_000, retry: 1,
  });
  return USE_BACKEND_CATEGORIES ? q.data ?? CATEGORY_INFO : CATEGORY_INFO;
}

export const useProviderCategories = () => useQuery({ queryKey: keys.mine, queryFn: categoriesApi.listMine, enabled: USE_BACKEND_CATEGORIES });
export const useMyCategoryRequests = () => useQuery({ queryKey: keys.requests, queryFn: categoriesApi.listRequests, enabled: USE_BACKEND_CATEGORIES });

/** Optimistic: the switch flips instantly and rolls back (with a message) if the server says no. */
export function useToggleCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; enabled: boolean }) => categoriesApi.toggle(v.id, v.enabled),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: keys.mine });
      const prev = qc.getQueryData<ProviderCategory[]>(keys.mine);
      qc.setQueryData<ProviderCategory[]>(keys.mine, (rows) => rows?.map((c) => (c.id === v.id ? { ...c, enabled: v.enabled } : c)));
      return { prev };
    },
    onError: (e: Error, _v, ctx) => { if (ctx?.prev) qc.setQueryData(keys.mine, ctx.prev); onError(e); },
    onSuccess: (r) => toast.success(r.enabled ? `${r.name} turned on — you can add services to it` : `${r.name} turned off for your business`),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.mine }),
  });
}

export function useCreateCategoryRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: categoriesApi.createRequest,
    onSuccess: () => { qc.invalidateQueries({ queryKey: keys.requests }); toast.success("Request sent. We usually reply within 2 business days."); },
    onError,
  });
}
