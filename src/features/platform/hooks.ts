"use client";

import { useQuery } from "@tanstack/react-query";
import { USE_BACKEND_PLATFORM } from "@/lib/flags";
import { platformApi } from "./api";

/** Refetches every 2 minutes so a maintenance switch reaches open tabs without a reload. */
export const usePlatform = () =>
  useQuery({ queryKey: ["platform"], queryFn: platformApi.get, enabled: USE_BACKEND_PLATFORM, refetchInterval: 120_000, retry: 1 });
