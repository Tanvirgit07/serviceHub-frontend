import type { BusinessSettings, StaffMember, StaffRole, StaffStatus } from "@/data/provider/businessData";
import type { ApiBusinessSettings, ApiStaff, BusinessDocument, DocumentType, StaffInput, StaffRoleApi, StaffStatusApi } from "./api";

/* ------------------------------- staff ---------------------------------- */
const ROLE_TO_UI: Record<StaffRoleApi, StaffRole> = {
  MANAGER: "Manager", TECHNICIAN: "Technician", CLEANER: "Cleaner", SUPPORT: "Support",
  PLUMBER: "Plumber", ELECTRICIAN: "Electrician", PAINTER: "Painter", CARPENTER: "Carpenter",
  APPLIANCE_TECH: "Appliance Tech", HELPER: "Helper", SPECIALIST: "Specialist",
};
const ROLE_TO_API: Record<StaffRole, StaffRoleApi> = {
  Manager: "MANAGER", Technician: "TECHNICIAN", Cleaner: "CLEANER", Support: "SUPPORT",
  Plumber: "PLUMBER", Electrician: "ELECTRICIAN", Painter: "PAINTER", Carpenter: "CARPENTER",
  "Appliance Tech": "APPLIANCE_TECH", Helper: "HELPER", Specialist: "SPECIALIST",
};
const STATUS_TO_UI: Record<StaffStatusApi, StaffStatus> = { ACTIVE: "Active", ON_LEAVE: "On leave", INACTIVE: "Inactive" };
const STATUS_TO_API: Record<StaffStatus, StaffStatusApi> = { Active: "ACTIVE", "On leave": "ON_LEAVE", Inactive: "INACTIVE" };

/** API staff → the `StaffMember` shape. */
export const toStaffMember = (s: ApiStaff): StaffMember => ({
  id: s.id, name: s.name, role: ROLE_TO_UI[s.role] ?? "Technician", phone: s.phone ?? "", email: s.email ?? "", status: STATUS_TO_UI[s.status],
  avatar: s.avatarUrl ?? "", services: 0, rating: 0, jobs: 0, joined: s.joinedAt,
  skills: s.skills ?? [], payType: s.payType, payAmount: s.payAmount,
  accountLinked: s.accountLinked, invitePending: s.invitePending, inviteUrl: s.inviteUrl,
});

export const toStaffInput = (f: Pick<StaffMember, "name" | "role" | "phone" | "email" | "status" | "avatar" | "skills" | "payType" | "payAmount">): StaffInput => ({
  name: f.name.trim(), role: ROLE_TO_API[f.role], status: STATUS_TO_API[f.status],
  ...(f.skills ? { skills: f.skills } : {}),
  ...(f.payType ? { payType: f.payType } : {}),
  ...(f.payAmount !== undefined ? { payAmount: Number(f.payAmount) || 0 } : {}),
  ...(f.phone.trim() ? { phone: f.phone.trim() } : {}), ...(f.email.trim() ? { email: f.email.trim() } : {}),
  ...(/^https:\/\//i.test(f.avatar) ? { avatarUrl: f.avatar } : {}),
});
export const statusToApi = (s: StaffStatus) => STATUS_TO_API[s];

/* ------------------------------ settings -------------------------------- */
/** API settings + the two profile fields (serviceAreas, isAcceptingOrders) → the dummy `BusinessSettings` shape. */
export const toBusinessSettings = (s: ApiBusinessSettings, areas: string[], active: boolean): BusinessSettings => ({ ...s, areas, active });
export const toApiSettings = ({ hours, booking, pricing, payments, notifications }: BusinessSettings): ApiBusinessSettings => ({ hours, booking, pricing, payments, notifications });

/** Returns a friendly message for the first problem found, or null when the settings can be saved. */
export function validateSettings(s: BusinessSettings): string | null {
  for (const [day, h] of Object.entries(s.hours)) {
    if (h.open && (!h.from || !h.to)) return `Set opening and closing times for ${day}.`;
    if (h.open && h.to <= h.from) return `${day}: closing time must be after opening time.`;
  }
  const num = (v: number, min: number, max: number, label: string) => (!Number.isFinite(v) || v < min || v > max ? `${label} must be between ${min} and ${max}.` : null);
  return (
    num(s.booking.minNoticeHours, 0, 720, "Minimum notice") ?? num(s.booking.maxPerDay, 1, 100, "Max bookings per day") ??
    num(s.booking.cancellationHours, 0, 720, "Cancellation window") ?? num(s.booking.bufferMinutes, 0, 480, "Buffer") ??
    num(s.pricing.taxPercent, 0, 100, "Tax") ?? num(s.pricing.travelFee, 0, 100000, "Travel fee") ??
    (Object.values(s.payments).some(Boolean) ? null : "Enable at least one payment method.") ??
    (s.areas.length > 40 ? "You can add up to 40 service areas." : null)
  );
}

/* ------------------------------ documents ------------------------------- */
export const DOCUMENT_TYPES: { value: DocumentType; label: string; hint: string }[] = [
  { value: "TRADE_LICENSE", label: "Trade licence", hint: "Valid city corporation trade licence" },
  { value: "NID", label: "Owner NID", hint: "Front & back of national ID" },
  { value: "TIN", label: "TIN certificate", hint: "Business or personal TIN" },
  { value: "OTHER", label: "Other document", hint: "Any extra proof you want to share" },
];
export const documentLabel = (t: DocumentType) => DOCUMENT_TYPES.find((d) => d.value === t)?.label ?? t;
export const REQUIRED_DOCUMENT_TYPES: DocumentType[] = ["TRADE_LICENSE", "NID", "TIN"];
export const missingDocuments = (docs: BusinessDocument[]) => REQUIRED_DOCUMENT_TYPES.filter((t) => !docs.some((d) => d.type === t));

export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

const MB = 1024 * 1024;
/** Client-side check before uploading. Returns an error message or null. */
export function checkUpload(file: File, kind: "image" | "document"): string | null {
  const imageTypes = ["image/jpeg", "image/png", "image/webp"];
  if (kind === "image") {
    if (!imageTypes.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
    if (file.size > 5 * MB) return "That image is too large. Please choose one under 5 MB.";
  } else {
    if (![...imageTypes, "application/pdf"].includes(file.type)) return "Please choose a PDF, JPG, PNG or WebP file.";
    if (file.size > 8 * MB) return "That file is too large. Please choose one under 8 MB.";
  }
  return null;
}
