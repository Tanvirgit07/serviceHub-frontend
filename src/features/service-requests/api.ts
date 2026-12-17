import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export type ServiceRequestStatus = "OPEN" | "ACCEPTED" | "CANCELLED" | "EXPIRED";
export type ServiceOfferStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

export interface CustomerOfferDto {
  id: string;
  providerId: string;
  providerName: string;
  providerRating: number;
  providerReviews: number;
  verified: boolean;
  price: number;
  durationMinutes: number;
  estimatedDate: string | null;
  message: string;
  status: ServiceOfferStatus;
  createdAt: string;
}

export interface CustomerServiceRequestDto {
  id: string;
  number: string;
  title: string;
  categoryName: string | null;
  description: string;
  area: string;
  addressId: string | null;
  preferredDate: string | null;
  budget: number | null;
  urgency: "FLEXIBLE" | "THIS_WEEK" | "URGENT";
  status: ServiceRequestStatus;
  acceptedOfferId: string | null;
  orderId: string | null;
  expiresAt: string;
  createdAt: string;
  offers: CustomerOfferDto[];
}

export interface ProviderServiceRequestDto {
  id: string;
  number: string;
  title: string;
  categoryName: string | null;
  description: string;
  area: string;
  preferredDate: string | null;
  budget: number | null;
  urgency: "FLEXIBLE" | "THIS_WEEK" | "URGENT";
  expiresAt: string;
  createdAt: string;
  customerFirstName: string;
  offersCount: number;
  myOffer: {
    id: string;
    price: number;
    durationMinutes: number;
    message: string;
    status: ServiceOfferStatus;
  } | null;
}

export interface CreateServiceRequestInput {
  title: string;
  categoryName?: string;
  description: string;
  area: string;
  addressId?: string;
  preferredDate?: string;
  budget?: number;
  urgency?: "FLEXIBLE" | "THIS_WEEK" | "URGENT";
}

const qs = (q?: Record<string, string | number | undefined>) => {
  if (!q) return "";
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};

export const serviceRequestsApi = {
  listMine: (params?: { status?: string; page?: number; limit?: number }) =>
    apiClientEnvelope<CustomerServiceRequestDto[]>(`/me/service-requests${qs(params)}`),
  create: (data: CreateServiceRequestInput) =>
    apiClient<CustomerServiceRequestDto>("/me/service-requests", { method: "POST", data }),
  cancel: (id: string) =>
    apiClient<{ id: string; status: string }>(`/me/service-requests/${id}/cancel`, { method: "POST" }),
  acceptOffer: (
    requestId: string,
    data: { offerId: string; addressId: string; scheduledAt: string; paymentMethod: "CARD" | "BKASH" | "NAGAD" | "CASH"; notes?: string },
  ) =>
    apiClient<{ orderId: string; orderNumber: string; paymentMethod: string }>(`/me/service-requests/${requestId}/accept`, {
      method: "POST",
      data,
    }),

  listForProvider: (params?: { search?: string; area?: string; categoryName?: string; page?: number; limit?: number }) =>
    apiClientEnvelope<ProviderServiceRequestDto[]>(`/provider/service-requests${qs(params)}`),
  sendOffer: (
    requestId: string,
    data: { price: number; durationMinutes: number; estimatedDate?: string; message: string },
  ) => apiClient<{ id: string; price: number; durationMinutes: number; status: string }>(`/provider/service-requests/${requestId}/offer`, { method: "POST", data }),
};
