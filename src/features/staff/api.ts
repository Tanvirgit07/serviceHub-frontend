import { apiClient } from "@/lib/api-client";
import type { ApiOrder, ApiOrderDetail } from "@/features/provider-orders/api";

export type StaffRoleCode =
  | "MANAGER"
  | "TECHNICIAN"
  | "CLEANER"
  | "SUPPORT"
  | "PLUMBER"
  | "ELECTRICIAN"
  | "PAINTER"
  | "CARPENTER"
  | "APPLIANCE_TECH"
  | "HELPER"
  | "SPECIALIST";

export type StaffPayType = "FIXED_MONTHLY" | "FIXED_DAILY" | "PERCENTAGE" | "PER_JOB";

export const STAFF_ROLE_OPTIONS: { value: StaffRoleCode; label: string }[] = [
  { value: "MANAGER", label: "Manager" },
  { value: "TECHNICIAN", label: "Technician" },
  { value: "PLUMBER", label: "Plumber" },
  { value: "ELECTRICIAN", label: "Electrician" },
  { value: "APPLIANCE_TECH", label: "Appliance Tech" },
  { value: "PAINTER", label: "Painter" },
  { value: "CARPENTER", label: "Carpenter" },
  { value: "CLEANER", label: "Cleaner" },
  { value: "HELPER", label: "Helper" },
  { value: "SUPPORT", label: "Support" },
  { value: "SPECIALIST", label: "Specialist" },
];

export const PAY_TYPE_OPTIONS: { value: StaffPayType; label: string; suffix: string }[] = [
  { value: "FIXED_MONTHLY", label: "Fixed Monthly Salary", suffix: "/ month" },
  { value: "FIXED_DAILY", label: "Fixed Daily Wage", suffix: "/ day" },
  { value: "PERCENTAGE", label: "Job Commission (%)", suffix: "% per job" },
  { value: "PER_JOB", label: "Fixed Per Job", suffix: "per job" },
];

export const roleLabel = (role: string) =>
  STAFF_ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role.replace(/_/g, " ");

export const formatPayTerms = (payType: StaffPayType, amount: number) => {
  if (payType === "PERCENTAGE") return `${amount}% per job`;
  if (payType === "PER_JOB") return `$${amount.toFixed(2)} / job`;
  if (payType === "FIXED_DAILY") return `$${amount.toFixed(2)} / day`;
  return `$${amount.toFixed(2)} / month`;
};

export interface StaffInviteInfo {
  staffId: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: StaffRoleCode;
  businessName: string;
  businessLogo: string | null;
  city: string | null;
  alreadyLinked: boolean;
}

export interface StaffMe {
  id: string;
  name: string;
  role: StaffRoleCode;
  skills: string[];
  phone: string | null;
  email: string | null;
  status: "ACTIVE" | "ON_LEAVE" | "INACTIVE";
  payType: StaffPayType;
  payAmount: number;
  avatarUrl: string | null;
  joinedAt: string;
  business: {
    id: string;
    accountId: string;
    businessName: string;
    logoUrl: string | null;
    phone: string;
    city: string | null;
    address: string;
  };
}

export interface StaffLedgerEntry {
  id: string;
  staffId: string;
  businessId: string;
  orderId: string | null;
  orderNumber: string | null;
  type: "EARNING" | "SALARY" | "BONUS" | "PAYOUT" | "ADJUSTMENT";
  amount: number;
  status: "UNPAID" | "PAID";
  note: string;
  paidAt: string | null;
  createdAt: string;
}

export interface StaffEarningsSummary {
  payType: StaffPayType;
  payAmount: number;
  unpaidTotal: number;
  paidTotal: number;
  completedJobs: number;
  entries: StaffLedgerEntry[];
}

export interface PublicJobPost {
  id: string;
  businessId: string;
  title: string;
  role: StaffRoleCode;
  skills: string[];
  description: string;
  requirements: string;
  workAreas: string[];
  payType: StaffPayType;
  payAmount: number;
  openings: number;
  filledCount: number;
  remainingOpenings: number;
  status: "OPEN" | "CLOSED" | "PAUSED" | "MODERATED";
  moderationNote?: string | null;
  applicationsCount?: number;
  createdAt: string;
  business?: {
    id: string;
    businessName: string;
    logoUrl: string | null;
    city: string | null;
    ratingAvg: number;
    ratingCount: number;
  };
}

export interface JobApplication {
  id: string;
  jobPostId: string;
  applicantName: string;
  phone: string;
  email: string;
  experienceYears: number;
  workAreas: string[];
  skills: string[];
  nidNumber: string | null;
  coverNote: string;
  resumeUrl: string | null;
  status: "PENDING" | "SHORTLISTED" | "HIRED" | "REJECTED";
  reviewNote: string | null;
  hiredStaffId: string | null;
  createdAt: string;
}

export const staffInviteApi = {
  get: (token: string) => apiClient<StaffInviteInfo>(`/auth/staff-invite/${encodeURIComponent(token)}`),
  accept: (data: { token: string; password: string; name?: string; phone?: string }) =>
    apiClient<{ account: { email: string; role: string } }>("/auth/staff-invite/accept", { method: "POST", data }),
};

export const staffPortalApi = {
  me: () => apiClient<StaffMe>("/staff/me"),
  orders: (status?: string) =>
    apiClient<ApiOrder[]>(`/staff/orders${status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : ""}`),
  order: (id: string) => apiClient<ApiOrderDetail>(`/staff/orders/${id}`),
  startOrder: (id: string) => apiClient<{ id: string; status: string }>(`/staff/orders/${id}/start`, { method: "POST" }),
  completeOrder: (id: string, code?: string) =>
    apiClient<{ id: string; status: string }>(`/staff/orders/${id}/complete`, { method: "POST", data: code ? { code } : {} }),
  earnings: () => apiClient<StaffEarningsSummary>("/staff/earnings"),
};

export const jobsApi = {
  listPublic: (params?: { search?: string; role?: string; area?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.role && params.role !== "ALL") sp.set("role", params.role);
    if (params?.area) sp.set("area", params.area);
    if (params?.page) sp.set("page", String(params.page));
    const qs = sp.toString();
    return apiClient<PublicJobPost[]>(`/jobs${qs ? `?${qs}` : ""}`);
  },
  apply: (
    jobId: string,
    data: {
      applicantName: string; phone: string; email: string; experienceYears: number;
      workAreas: string[]; skills: string[]; nidNumber?: string; coverNote: string;
    },
  ) => apiClient<JobApplication>(`/jobs/${jobId}/apply`, { method: "POST", data }),

  listProvider: () => apiClient<PublicJobPost[]>("/provider/jobs"),
  createProvider: (data: {
    title: string; role: StaffRoleCode; skills: string[]; description: string;
    requirements: string; workAreas: string[]; payType: StaffPayType; payAmount: number; openings: number;
  }) => apiClient<PublicJobPost>("/provider/jobs", { method: "POST", data }),
  updateProvider: (id: string, data: Partial<PublicJobPost>) =>
    apiClient<PublicJobPost>(`/provider/jobs/${id}`, { method: "PATCH", data }),
  deleteProvider: (id: string) => apiClient<null>(`/provider/jobs/${id}`, { method: "DELETE" }),
  listApplications: (jobId: string) => apiClient<JobApplication[]>(`/provider/jobs/${jobId}/applications`),
  decideApplication: (appId: string, data: { status: "SHORTLISTED" | "HIRED" | "REJECTED"; reviewNote?: string }) =>
    apiClient<{ application: JobApplication; inviteUrl?: string }>(`/provider/jobs/applications/${appId}`, { method: "PATCH", data }),
};
