"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { categoriesApi } from "@/features/categories/api";
import { catalogApi, NotFoundError, type CatalogQuery } from "./api";
import { toDetailView, toService } from "./adapter";

export const catalogKeys = {
  list: (q: CatalogQuery) => ["catalog", "list", q] as const,
  detail: (id: string) => ["catalog", "detail", id] as const,
  favIds: ["catalog", "favorite-ids"] as const,
  favorites: ["catalog", "favorites"] as const,
};

/** Filtered, server-paginated list ("Load more" = next page). `q` must not include `page`. */
export function useCatalogList(q: CatalogQuery, enabled = true) {
  return useInfiniteQuery({
    queryKey: catalogKeys.list(q),
    queryFn: ({ pageParam, signal }) => catalogApi.list({ ...q, page: pageParam }, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: USE_BACKEND_CATALOG && enabled,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
    retry: 1,
  });
}

/** A short list of services (home page "most booked", etc). Returns `Service`-shaped cards. */
export function useCatalogCards(q: CatalogQuery) {
  return useQuery({
    queryKey: catalogKeys.list(q), queryFn: async ({ signal }) => (await catalogApi.list(q, signal)).items.map(toService),
    enabled: USE_BACKEND_CATALOG, staleTime: 5 * 60_000, retry: 1,
  });
}

/** Real categories (with ids, for mapping `meta.categoryCounts`). */
export function useCatalogCategories() {
  return useQuery({ queryKey: ["catalog", "categories"], queryFn: () => categoriesApi.listPublic(), enabled: USE_BACKEND_CATALOG, staleTime: 5 * 60_000, retry: 1 });
}

/** Per-category published counts keyed by category id (`meta.categoryCounts`). */
export function useCategoryCounts() {
  return useQuery({
    queryKey: ["catalog", "category-counts"],
    queryFn: async ({ signal }) => { const p = await catalogApi.list({ limit: 1 }, signal); return { counts: p.meta.categoryCounts ?? {}, total: p.meta.total }; },
    enabled: USE_BACKEND_CATALOG, staleTime: 5 * 60_000, retry: 1,
  });
}

export function useCatalogDetail(id: string) {
  return useQuery({
    queryKey: catalogKeys.detail(id), queryFn: async () => toDetailView(await catalogApi.get(id)),
    enabled: USE_BACKEND_CATALOG && !!id, staleTime: 60_000,
    retry: (count, err) => !(err instanceof NotFoundError) && count < 1,
  });
}

/* ------------------------------- favorites -------------------------------- */

/** Heart state for signed-in customers. Providers/admins get `canFavorite=false` (no hearts). */
export function useFavorites() {
  const { data: session, status } = useSession();
  const qc = useQueryClient();
  const router = useRouter();
  const role = String(session?.user?.role || "").toUpperCase();
  const signedIn = status === "authenticated";
  const isCustomer = signedIn && role === "CUSTOMER";
  const canFavorite = status !== "authenticated" || isCustomer; // signed-out users see hearts and are sent to sign-in

  const ids = useQuery({ queryKey: catalogKeys.favIds, queryFn: catalogApi.favoriteIds, enabled: USE_BACKEND_CATALOG && isCustomer, staleTime: 5 * 60_000 });

  const mutation = useMutation<unknown, Error, { id: string; add: boolean }, { prev: string[] }>({
    mutationFn: ({ id, add }) => (add ? catalogApi.addFavorite(id) : catalogApi.removeFavorite(id)),
    onMutate: async ({ id, add }) => {
      await qc.cancelQueries({ queryKey: catalogKeys.favIds });
      const prev = qc.getQueryData<string[]>(catalogKeys.favIds) ?? [];
      qc.setQueryData<string[]>(catalogKeys.favIds, add ? prev.includes(id) ? prev : [...prev, id] : prev.filter((x) => x !== id));
      return { prev };
    },
    onSuccess: (_data, vars) => {
      if (!vars.add) toast.success("Removed from favorites");
    },
    onError: (e, _v, ctx) => {
      if (ctx) qc.setQueryData(catalogKeys.favIds, ctx.prev);
      toast.error(e.message || "Could not update your favorites");
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: catalogKeys.favorites }); },
  });

  const set = new Set(ids.data ?? []);
  const toggle = (id: string) => {
    if (!signedIn) {
      const here = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/services";
      router.push(`/signin?callbackUrl=${encodeURIComponent(here)}`);
      return;
    }
    if (!isCustomer || mutation.isPending) return;
    mutation.mutate({ id, add: !set.has(id) });
  };
  return {
    canFavorite, isFav: (id: string) => set.has(id), toggle,
    pending: mutation.isPending || (isCustomer && ids.isLoading), pendingId: mutation.isPending ? mutation.variables?.id : undefined,
  };
}

const FAV_PAGE = 12;
export function useFavoritesList() {
  const { data: session } = useSession();
  const enabled = USE_BACKEND_CATALOG && String(session?.user?.role || "").toUpperCase() === "CUSTOMER";
  return useInfiniteQuery({
    queryKey: catalogKeys.favorites,
    queryFn: async ({ pageParam }) => ({ page: pageParam, items: await catalogApi.favorites(pageParam, FAV_PAGE) }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.items.length === FAV_PAGE ? last.page + 1 : undefined),
    enabled, staleTime: 30_000,
  });
}
