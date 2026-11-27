"use client";

import { useQuery } from "@tanstack/react-query";
import { NotFoundError, publicProviderApi } from "./api";
import { USE_LIVE_PROVIDER_PAGE } from "./flag";

export const usePublicProvider = (id: string) =>
  useQuery({
    queryKey: ["public-provider", id], queryFn: () => publicProviderApi.get(id), enabled: USE_LIVE_PROVIDER_PAGE && !!id,
    retry: (count, err) => !(err instanceof NotFoundError) && count < 1, staleTime: 60_000,
  });
