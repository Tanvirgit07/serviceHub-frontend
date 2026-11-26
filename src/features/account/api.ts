import { getSession } from "next-auth/react";
import { apiClient } from "@/lib/api-client";

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1";

export interface MeProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  createdAt: string;
  lastActiveAt: string | null;
  businessProfile: { id: string; businessName: string; phone: string; address: string } | null;
}

export interface ApiAddress {
  id: string;
  label: string;
  line1: string;
  area: string | null;
  city: string;
  isDefault: boolean;
}
export interface AddressInput { label: string; line1: string; area?: string | null; city: string; isDefault?: boolean }

export interface Preferences {
  notifications: { booking: boolean; payment: boolean; messages: boolean; promotions: boolean; email: boolean; sms: boolean; push: boolean };
  privacy: { showProfile: boolean; analytics: boolean };
}
export type PreferencesPatch = { notifications?: Partial<Preferences["notifications"]>; privacy?: Partial<Preferences["privacy"]> };

export const accountApi = {
  getMe: () => apiClient<MeProfile>("/me"),
  updateMe: (data: { name?: string; phone?: string | null; avatarUrl?: string | null }) => apiClient<MeProfile>("/me", { method: "PATCH", data }),
  changePassword: (data: { currentPassword: string; newPassword: string }) => apiClient<null>("/me/password", { method: "PATCH", data }),

  listAddresses: () => apiClient<ApiAddress[]>("/me/addresses"),
  createAddress: (data: AddressInput) => apiClient<ApiAddress>("/me/addresses", { method: "POST", data }),
  updateAddress: (id: string, data: Partial<AddressInput>) => apiClient<ApiAddress>(`/me/addresses/${id}`, { method: "PATCH", data }),
  deleteAddress: (id: string) => apiClient<null>(`/me/addresses/${id}`, { method: "DELETE" }),

  getPreferences: () => apiClient<Preferences>("/me/preferences"),
  updatePreferences: (data: PreferencesPatch) => apiClient<Preferences>("/me/preferences", { method: "PATCH", data }),

  forgotPassword: (email: string) => apiClient<{ devResetToken?: string | null } | undefined>("/auth/forgot-password", { method: "POST", data: { email } }),
  resetPassword: (data: { token: string; password: string }) => apiClient<null>("/auth/reset-password", { method: "POST", data }),

  /** Multipart upload — `apiClient` only sends JSON, so this one call uses fetch with the session token. */
  async uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
    const session = await getSession();
    const token = (session?.user as { accessToken?: string } | undefined)?.accessToken;
    const form = new FormData();
    form.append("avatar", file);
    const res = await fetch(`${BASE_URL}/me/avatar`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
    const json = await res.json().catch(() => null);
    if (!res.ok || json?.success === false) throw new Error(json?.message || "Could not upload the photo");
    return json.data as { avatarUrl: string };
  },
};
