import { getSession } from "next-auth/react";
import { apiClient } from "@/lib/api-client";

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export type BusinessType = "INDIVIDUAL" | "COMPANY";
export type BusinessStatus = "PENDING" | "VERIFIED" | "REJECTED" | "SUSPENDED";
export type DocumentType = "TRADE_LICENSE" | "NID" | "TIN" | "OTHER";
export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED";
export type HistoryTone = "INFO" | "SUCCESS" | "WARNING" | "DANGER";

export interface BusinessDocument {
  id: string; type: DocumentType; fileName: string; fileUrl: string; mimeType: string | null; size: number; status: DocumentStatus; uploadedAt: string;
}
export interface BusinessHistoryItem { id: string; title: string; by: string; note: string; tone: HistoryTone; createdAt: string }
export interface Business {
  id: string; businessType?: BusinessType; businessName: string; description: string; phone: string; address: string; city: string | null;
  nidNumber?: string | null; tradeLicenseNumber?: string | null;
  category: { id: string; name: string; slug: string } | null; employees: number | null; experienceYears: number | null;
  logoUrl: string | null; coverUrl: string | null; serviceAreas: string[]; isAcceptingOrders: boolean; status: BusinessStatus;
  verifiedAt: string | null; staffCount: number; documents: BusinessDocument[]; history: BusinessHistoryItem[]; createdAt: string; updatedAt: string;
}
export interface BusinessInput {
  businessType?: BusinessType; businessName?: string; description?: string | null; phone?: string; address?: string;
  nidNumber?: string | null; tradeLicenseNumber?: string | null;
  categoryId?: string | null; city?: string;
  employees?: number; experienceYears?: number; serviceAreas?: string[]; isAcceptingOrders?: boolean;
}

export interface DayHoursApi { open: boolean; from: string; to: string }
export interface ApiBusinessSettings {
  hours: Record<string, DayHoursApi>;
  booking: { autoAccept: boolean; minNoticeHours: number; maxPerDay: number; cancellationHours: number; bufferMinutes: number };
  pricing: { currency: "USD" | "BDT"; taxPercent: number; showFeeBreakdown: boolean; travelFee: number };
  payments: { card: boolean; bkash: boolean; nagad: boolean; cash: boolean };
  notifications: { newOrder: boolean; orderUpdates: boolean; payouts: boolean; reviews: boolean; marketing: boolean; email: boolean; sms: boolean };
}

import type { StaffLedgerEntry, StaffPayType, StaffRoleCode } from "@/features/staff/api";

export type StaffRoleApi = StaffRoleCode;
export type StaffStatusApi = "ACTIVE" | "ON_LEAVE" | "INACTIVE";
export interface ApiStaff {
  id: string; name: string; role: StaffRoleApi; skills: string[]; phone: string | null; email: string | null; status: StaffStatusApi;
  payType: StaffPayType; payAmount: number; accountLinked?: boolean; invitePending?: boolean; inviteUrl?: string | null;
  avatarUrl: string | null; joinedAt: string; createdAt: string; updatedAt: string;
}
export interface ApiStaffPayroll extends ApiStaff {
  unpaidAmount: number;
  paidAmount: number;
  completedJobs: number;
}
export interface StaffInput {
  name: string; role: StaffRoleApi; skills?: string[]; phone?: string; email?: string;
  status?: StaffStatusApi; payType?: StaffPayType; payAmount?: number; avatarUrl?: string;
}

/** Multipart upload — `apiClient` only sends JSON, so uploads use fetch with the session token (same as accountApi.uploadAvatar). */
async function upload<T>(path: string, form: FormData, fallback: string): Promise<{ data: T; message: string }> {
  const session = await getSession();
  const token = (session?.user as { accessToken?: string } | undefined)?.accessToken;
  const res = await fetch(`${BASE_URL}${path}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) throw new Error(json?.message || fallback);
  return { data: json.data as T, message: (json.message as string) || "" };
}

export const businessApi = {
  get: () => apiClient<Business | null>("/provider/business"),
  save: (data: BusinessInput) => apiClient<Business>("/provider/business", { method: "PUT", data }),
  async uploadLogo(file: File) {
    const form = new FormData(); form.append("image", file);
    return (await upload<{ logoUrl: string }>("/provider/business/logo", form, "Could not upload the logo")).data;
  },
  async uploadCover(file: File) {
    const form = new FormData(); form.append("image", file);
    return (await upload<{ coverUrl: string }>("/provider/business/cover", form, "Could not upload the cover photo")).data;
  },
  uploadDocument(v: { type: DocumentType; file: File }) {
    const form = new FormData(); form.append("type", v.type); form.append("file", v.file);
    return upload<{ document: BusinessDocument; status: BusinessStatus }>("/provider/business/documents", form, "Could not upload the document");
  },
  deleteDocument: (id: string) => apiClient<null>(`/provider/business/documents/${id}`, { method: "DELETE" }),

  getSettings: () => apiClient<ApiBusinessSettings>("/provider/business/settings"),
  saveSettings: (data: ApiBusinessSettings) => apiClient<ApiBusinessSettings>("/provider/business/settings", { method: "PUT", data }),

  listStaff: () => apiClient<ApiStaff[]>("/provider/staff"),
  createStaff: (data: StaffInput) => apiClient<ApiStaff>("/provider/staff", { method: "POST", data }),
  updateStaff: (id: string, data: Partial<StaffInput>) => apiClient<ApiStaff>(`/provider/staff/${id}`, { method: "PATCH", data }),
  deleteStaff: (id: string) => apiClient<null>(`/provider/staff/${id}`, { method: "DELETE" }),
  sendStaffInvite: (id: string) => apiClient<{ inviteToken: string; inviteUrl: string; expiresAt: string }>(`/provider/staff/${id}/invite`, { method: "POST" }),
  payrollSummary: () => apiClient<ApiStaffPayroll[]>("/provider/staff/payroll/summary"),
  staffLedger: (id: string) => apiClient<StaffLedgerEntry[]>(`/provider/staff/${id}/ledger`),
  recordStaffPayout: (id: string, data: { mode: "SETTLE_EARNINGS" | "SALARY" | "BONUS"; amount?: number; note?: string }) =>
    apiClient<unknown>(`/provider/staff/${id}/payout`, { method: "POST", data }),
};
