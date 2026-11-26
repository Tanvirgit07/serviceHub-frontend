import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  servicesApi,
  CreateServicePayload,
  UpdateServicePayload,
  GetAllServicesQuery,
} from "../api/services.api";

import { demoDelete, demoGet, demoList, demoUpdate, isDemoId } from "@/data/provider/servicesDemo";
import type { Service } from "../api/services.api";

/**
 * The project runs on dummy data (localStorage) until the services backend is wired in.
 * Set NEXT_PUBLIC_USE_BACKEND_SERVICES=true to talk to the real API instead.
 */
const USE_BACKEND = process.env.NEXT_PUBLIC_USE_BACKEND_SERVICES === "true";
const asService = (s: unknown) => s as Service;

// Query keys for caching and invalidation
export const serviceKeys = {
  all: ["services"] as const,
  lists: () => [...serviceKeys.all, "list"] as const,
  list: (filters?: GetAllServicesQuery) =>
    [...serviceKeys.lists(), { filters }] as const,
  myServices: () => [...serviceKeys.all, "my-services"] as const,
  details: () => [...serviceKeys.all, "detail"] as const,
  detail: (id: string) => [...serviceKeys.details(), id] as const,
};

/**
 * Hook to fetch all services owned by the logged-in provider
 */
export function useMyServices() {
  return useQuery({
    queryKey: serviceKeys.myServices(),
    queryFn: async () => (USE_BACKEND ? servicesApi.getMyServices() : (demoList() as unknown as Service[])),
  });
}

/**
 * Hook to fetch a single service's details by ID
 */
export function useServiceDetails(id: string) {
  return useQuery({
    queryKey: serviceKeys.detail(id),
    queryFn: async () => {
      if (USE_BACKEND && !isDemoId(id)) return servicesApi.getServiceDetails(id);
      const found = demoGet(id);
      if (!found) throw new Error("Service not found");
      return asService(found);
    },
    enabled: Boolean(id),
  });
}

/**
 * Hook to fetch public services with optional filters (search, price, availability)
 */
export function useAllServices(filters?: GetAllServicesQuery) {
  return useQuery({
    queryKey: serviceKeys.list(filters),
    queryFn: () => servicesApi.getAllServices(filters),
  });
}

/**
 * Hook to create a new service
 */
export function useCreateService() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: CreateServicePayload) =>
      servicesApi.createService(payload),
    onSuccess: (data) => {
      // Invalidate relevant queries so UI refreshes automatically
      queryClient.invalidateQueries({ queryKey: serviceKeys.myServices() });
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });

      toast.success(`Service "${data.title}" created successfully!`);
      router.push("/provider/p_services");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create service. Please try again.");
    },
  });
}

/**
 * Hook to update an existing service (Full edit with redirect)
 */
export function useUpdateService() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateServicePayload;
    }) => (USE_BACKEND && !isDemoId(id) ? servicesApi.updateService(id, payload) : Promise.resolve(asService(demoUpdate(id, payload)))),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.myServices() });
      queryClient.invalidateQueries({ queryKey: serviceKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });

      toast.success("Service updated successfully!");
      router.push("/provider/p_services");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update service. Please try again.");
    },
  });
}

/**
 * Hook to quickly toggle service availability (Active/Paused) without page redirect
 */
export function useToggleAvailability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      availability,
    }: {
      id: string;
      availability: boolean;
    }) => (USE_BACKEND && !isDemoId(id) ? servicesApi.updateService(id, { availability }) : Promise.resolve(asService(demoUpdate(id, { availability })))),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.myServices() });
      queryClient.invalidateQueries({ queryKey: serviceKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });

      toast.success(
        `Service is now ${variables.availability ? "Active (Online)" : "Paused (Offline)"}`
      );
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update availability status.");
    },
  });
}

/**
 * Hook to delete a service
 */
export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (USE_BACKEND && !isDemoId(id)) return servicesApi.deleteService(id);
      demoDelete(id);
      return undefined as unknown as Service;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.myServices() });
      queryClient.invalidateQueries({ queryKey: serviceKeys.lists() });

      toast.success("Service deleted successfully!");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete service. Please try again.");
    },
  });
}
