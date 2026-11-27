"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  Star,
  CheckCircle2,
  Briefcase,
  Camera,
  Save,
  Loader2,
  Plus,
  X,
  CreditCard,
  KeyRound,
  Bell,
  Eye,
  Sparkles,
  Award,
  Calendar,
  Check,
  MessageSquare,
  ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import PProfileLive from "./PProfileLive";

export interface ProviderProfileData {
  // Basic & Business Info
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  whatsapp: string;
  category: string;
  experienceYears: number;
  avatarUrl: string;
  coverUrl: string;
  bio: string;

  // Location & Coverage
  address: string;
  city: string;
  serviceAreas: string[];

  // Business Hours & Availability
  workingDays: string;
  workingHours: string;
  isAcceptingOrders: boolean;

  // Verification & Credentials
  nidNumber: string;
  tradeLicense: string;
  isVerified: boolean;
  rating: number;
  totalReviews: number;
  completedJobs: number;

  // Payout & Banking
  payoutMethod: "bank" | "bkash" | "nagad";
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchName: string;
  routingNumber: string;

  // Notification Preferences
  emailNotifications: boolean;
  smsNotifications: boolean;
  whatsappAlerts: boolean;
}

const STORAGE_KEY = "servicehub_provider_profile_v1";

const DEFAULT_PROVIDER_PROFILE: ProviderProfileData = {
  businessName: "Tanvir Cooling & Appliance Solutions",
  ownerName: "Tanvir Ahmed",
  email: "tanvir.cooling@servicehub.com",
  phone: "+880 1812-345678",
  whatsapp: "+880 1712-345678",
  category: "Appliances",
  experienceYears: 6,
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop",
  coverUrl: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1200&auto=format&fit=crop",
  bio: "Premier heating, ventilation, air conditioning (HVAC) and home appliance repair specialist in Dhaka. Providing professional AC jet wash servicing, gas refills, compressor replacements, and electronic diagnostics with 100% genuine parts warranty.",
  address: "House 42, Road 11, Block D, Banani, Dhaka - 1213",
  city: "Dhaka",
  serviceAreas: [
    "Banani",
    "Gulshan 1 & 2",
    "Uttara",
    "Dhanmondi",
    "Bashundhara R/A",
    "Mohakhali",
    "Baridhara DOHS",
  ],
  workingDays: "Saturday - Thursday",
  workingHours: "09:00 AM - 08:00 PM",
  isAcceptingOrders: true,
  nidNumber: "5912-8841-92301",
  tradeLicense: "TRAD/DNCC/049120/2023",
  isVerified: true,
  rating: 4.9,
  totalReviews: 320,
  completedJobs: 580,
  payoutMethod: "bank",
  bankName: "City Bank Limited",
  accountName: "Tanvir Ahmed",
  accountNumber: "2104-5891-2300-1",
  branchName: "Gulshan Avenue Branch",
  routingNumber: "225271890",
  emailNotifications: true,
  smsNotifications: true,
  whatsappAlerts: true,
};

const CATEGORY_OPTIONS = [
  "Appliances",
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Painting",
  "Carpentry",
  "Shifting",
];

/** Resize + compress a chosen image to a data URL so it fits in localStorage. */
function fileToDataUrl(file: File, maxSide: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("decode"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Image picker: choose a file from the device, see a live preview, replace or remove it. */
function ImageUpload({
  value,
  onChange,
  variant,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  variant: "avatar" | "cover";
  id: string;
}) {
  const [busy, setBusy] = useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const has = !!value.trim();

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file (JPG, PNG or WebP).");
    if (file.size > 8 * 1024 * 1024) return toast.error("Image is too large. Please choose one under 8 MB.");
    setBusy(true);
    try {
      onChange(await fileToDataUrl(file, variant === "avatar" ? 480 : 1600));
      toast.success(variant === "avatar" ? "Logo selected — save to apply." : "Cover photo selected — save to apply.");
    } catch {
      toast.error("Could not read that image. Try another file.");
    } finally {
      setBusy(false);
    }
  };

  const box = variant === "avatar" ? "h-28 w-28" : "aspect-[16/5] w-full";

  return (
    <div className={`flex gap-4 ${variant === "avatar" ? "items-center" : "flex-col"}`}>
      <input ref={inputRef} id={id} type="file" accept="image/*" className="hidden" onChange={pick} />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={`group relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/40 transition-colors hover:border-primary/50 hover:bg-muted ${box}`}
        aria-label={has ? "Replace image" : "Choose image"}
      >
        {has ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1.5 px-3 text-center text-muted-foreground">
            <ImageIcon className="h-6 w-6" />
            <span className="text-xs font-medium">Click to choose</span>
          </span>
        )}
        {has && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Camera className="mr-1.5 h-4 w-4" /> Change
          </span>
        )}
      </button>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()} className="h-10 gap-2 rounded-xl text-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {has ? "Replace image" : "Choose image"}
          </Button>
          {has && (
            <Button type="button" variant="ghost" onClick={() => onChange("")} className="h-10 gap-1.5 rounded-xl text-sm text-destructive hover:bg-destructive/10 hover:text-destructive">
              <X className="h-4 w-4" /> Remove
            </Button>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {variant === "avatar" ? "Square image works best. JPG, PNG or WebP." : "Wide image, about 1600×500, works best. JPG, PNG or WebP."}
        </p>
      </div>
    </div>
  );
}

const TABS = [
  { id: "business", label: "Business Details", hint: "Name, category, bio & photos", icon: Building2 },
  { id: "contact", label: "Locations & Hours", hint: "Phone, address & service areas", icon: MapPin },
  { id: "payout", label: "Payout & Banking", hint: "How you get paid", icon: CreditCard },
  { id: "security", label: "Credentials & Security", hint: "Verification & password", icon: ShieldCheck },
] as const;

/** Live mode (NEXT_PUBLIC_USE_BACKEND_BUSINESS=true) uses the API-backed page; otherwise the dummy (localStorage) page below. */
export default function PProfile({ overview }: { overview?: React.ReactNode }) {
  return USE_BACKEND_BUSINESS ? <PProfileLive overview={overview} /> : <PProfileDummy overview={overview} />;
}

function PProfileDummy({ overview }: { overview?: React.ReactNode }) {
  const { data: session } = useSession();
  const [profile, setProfile] = useState<ProviderProfileData>(DEFAULT_PROVIDER_PROFILE);
  const [activeTab, setActiveTab] = useState<"business" | "contact" | "payout" | "security">("business");
  const [isSaving, setIsSaving] = useState(false);
  const [newAreaInput, setNewAreaInput] = useState("");

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Load stored profile from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setProfile(JSON.parse(stored));
      } else if (session?.user) {
        setProfile((prev) => ({
          ...prev,
          ownerName: session.user.name || prev.ownerName,
          email: session.user.email || prev.email,
        }));
      }
    } catch {
      // Fallback to default
    }
  }, [session]);

  const handleInputChange = <K extends keyof ProviderProfileData>(
    field: K,
    value: ProviderProfileData[K]
  ) => {
    setProfile((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddArea = () => {
    const trimmed = newAreaInput.trim();
    if (!trimmed) return;
    if (profile.serviceAreas.includes(trimmed)) {
      toast.error("This area is already in your service list.");
      return;
    }
    setProfile((prev) => ({
      ...prev,
      serviceAreas: [...prev.serviceAreas, trimmed],
    }));
    setNewAreaInput("");
  };

  const handleRemoveArea = (areaToRemove: string) => {
    setProfile((prev) => ({
      ...prev,
      serviceAreas: prev.serviceAreas.filter((area) => area !== areaToRemove),
    }));
  };

  const handleSaveProfile = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      setTimeout(() => {
        setIsSaving(false);
        toast.success("Provider profile updated successfully!");
      }, 500);
    } catch {
      setIsSaving(false);
      toast.error("Failed to save changes. Please try again.");
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword || !newPassword) {
      toast.error("Please fill in current and new password.");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    setIsUpdatingPassword(true);
    setTimeout(() => {
      setIsUpdatingPassword(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed successfully!");
    }, 600);
  };

  const initials = profile.ownerName
    ? profile.ownerName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "PR";

  return (
    <div className="p-6 space-y-6">
      <div className="space-y-6">
        
        {/* Header Title & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Business Profile
              </h1>

            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Manage your business identity, service coverage areas, operating hours, and payout details.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="text-xs rounded-xl gap-1.5 shadow-2xs"
            >
              <Link href="/services" target="_blank">
                <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                <span>View Marketplace</span>
              </Link>
            </Button>

            <Button
              size="sm"
              onClick={() => handleSaveProfile()}
              disabled={isSaving}
              className="text-xs rounded-xl gap-1.5 shadow-xs font-semibold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Hero Card with Cover & Avatar */}
        <div className="rounded-3xl border border-border/70 bg-card overflow-hidden shadow-2xs">
          {/* Cover Photo */}
          <div className="relative h-56 sm:h-72 lg:h-80 w-full bg-muted/40">
            {profile.coverUrl ? (
              <Image
                src={profile.coverUrl}
                alt="Cover"
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1536px) 100vw, 1400px"
              />
            ) : (
              <div className="w-full h-full bg-linear-to-r from-primary/20 via-primary/10 to-muted" />
            )}
            <div className="absolute inset-0 bg-linear-to-t from-black/35 via-transparent to-transparent" />
            
            {/* Quick Availability Badge */}
            <div className="absolute top-4 right-4 z-10">
              <button
                type="button"
                onClick={() =>
                  handleInputChange("isAcceptingOrders", !profile.isAcceptingOrders)
                }
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold backdrop-blur-md transition-all shadow-sm ${
                  profile.isAcceptingOrders
                    ? "bg-emerald-500/90 text-white"
                    : "bg-muted/90 text-muted-foreground"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    profile.isAcceptingOrders ? "bg-white animate-pulse" : "bg-muted-foreground"
                  }`}
                />
                <span>
                  {profile.isAcceptingOrders ? "Accepting Orders" : "Orders Paused"}
                </span>
              </button>
            </div>
          </div>

          {/* Profile Overview Strip */}
          <div className="p-5 sm:p-6 pt-0 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-14 mb-4">
              {/* Avatar + Main Identity */}
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="relative group">
                  <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-card rounded-2xl shadow-md">
                    {profile.avatarUrl && (
                      <AvatarImage src={profile.avatarUrl} alt={profile.businessName} />
                    )}
                    <AvatarFallback className="bg-primary/10 text-primary font-black text-2xl rounded-2xl">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <label
                    htmlFor="avatar-upload"
                    className="absolute bottom-1 right-1 h-7 w-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center cursor-pointer shadow-xs hover:scale-105 transition-transform"
                    title="Change Profile Photo"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (!file.type.startsWith("image/")) return toast.error("Please choose an image file.");
                        try {
                          handleInputChange("avatarUrl", await fileToDataUrl(file, 480));
                          toast.success("Avatar image updated — save to apply.");
                        } catch {
                          toast.error("Could not read that image.");
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl sm:text-2xl font-black text-foreground">
                      {profile.businessName}
                    </h2>
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary uppercase">
                      {profile.category}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
                    <span className="font-semibold text-foreground">{profile.ownerName}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-muted-foreground" />
                      {profile.city}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <Sparkles className="h-3 w-3" />
                      {profile.experienceYears}+ Yrs Experience
                    </span>
                  </p>
                </div>
              </div>

              {/* Performance Metrics Badges */}
              <div className="flex items-center gap-3 bg-muted/30 border border-border/70 rounded-2xl p-2.5 sm:px-4">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-amber-500 font-bold text-sm sm:text-base">
                    <Star className="h-4 w-4 fill-amber-500" />
                    <span>{profile.rating}</span>
                  </div>
                  <span className="text-xs text-muted-foreground block">
                    {profile.totalReviews} Reviews
                  </span>
                </div>

                <div className="h-7 w-px bg-border/80" />

                <div className="text-center">
                  <span className="text-sm sm:text-base font-extrabold text-foreground block">
                    {profile.completedJobs}+
                  </span>
                  <span className="text-xs text-muted-foreground block">
                    Jobs Done
                  </span>
                </div>

                <div className="h-7 w-px bg-border/80" />

                <div className="text-center">
                  <span className="text-sm sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 block">
                    100%
                  </span>
                  <span className="text-xs text-muted-foreground block">
                    Verified
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overview slot (completeness + verification) */}
        {overview}

        {/* Settings layout: left navigation + active panel */}
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <nav aria-label="Profile sections" className="rounded-3xl border border-border/70 bg-card p-3 shadow-2xs lg:sticky lg:top-24">
            <p className="px-3 pb-2 pt-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Profile settings</p>
            <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-all lg:w-full ${
                      active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-primary-foreground/15" : "bg-muted"}`}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block whitespace-nowrap text-sm font-semibold lg:whitespace-normal">{t.label}</span>
                      <span className={`hidden text-xs lg:block ${active ? "text-primary-foreground/75" : "text-muted-foreground"}`}>{t.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="min-w-0 space-y-6">
        {/* Tab 1: Business Details Form */}
        {activeTab === "business" && (
          <form
            onSubmit={(e) => handleSaveProfile(e)}
            className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-6"
          >
            <div className="space-y-1 border-b border-border/60 pb-4">
              <h3 className="text-lg font-bold text-foreground">
                Business Identity & Overview
              </h3>
              <p className="text-sm text-muted-foreground">
                This information is displayed publicly on your service listings and provider card.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              {/* Business Name */}
              <div className="space-y-2">
                <label htmlFor="biz-name" className="font-semibold text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  <span>Business / Company Name</span>
                </label>
                <Input
                  id="biz-name"
                  type="text"
                  value={profile.businessName}
                  onChange={(e) => handleInputChange("businessName", e.target.value)}
                  placeholder="e.g. Tanvir Cooling & Appliance Care"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* Owner / Contact Person */}
              <div className="space-y-2">
                <label htmlFor="biz-owner" className="font-semibold text-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-primary" />
                  <span>Owner / Representative Name</span>
                </label>
                <Input
                  id="biz-owner"
                  type="text"
                  value={profile.ownerName}
                  onChange={(e) => handleInputChange("ownerName", e.target.value)}
                  placeholder="e.g. Tanvir Ahmed"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* Primary Trade / Category */}
              <div className="space-y-2">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-primary" />
                  <span>Primary Service Category</span>
                </label>
                <Select value={profile.category} onValueChange={(v) => handleInputChange("category", v)}>
                  <SelectTrigger aria-label="Primary service category" className="h-12 rounded-xl px-4 text-sm font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORY_OPTIONS.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Experience in Years */}
              <div className="space-y-2">
                <label htmlFor="biz-exp" className="font-semibold text-foreground flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-primary" />
                  <span>Experience (Years in Business)</span>
                </label>
                <Input
                  id="biz-exp"
                  type="number"
                  min="0"
                  max="50"
                  value={profile.experienceYears}
                  onChange={(e) =>
                    handleInputChange("experienceYears", parseInt(e.target.value) || 0)
                  }
                  className="rounded-xl h-12 text-sm"
                />
              </div>

              {/* Logo */}
              <div className="space-y-2">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-primary" />
                  <span>Logo / Avatar Image</span>
                </label>
                <ImageUpload id="avatar-file" variant="avatar" value={profile.avatarUrl} onChange={(v) => handleInputChange("avatarUrl", v)} />
              </div>

              {/* Cover Photo */}
              <div className="space-y-2 md:col-span-2">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Camera className="h-3.5 w-3.5 text-primary" />
                  <span>Banner / Cover Photo</span>
                </label>
                <ImageUpload id="cover-file" variant="cover" value={profile.coverUrl} onChange={(v) => handleInputChange("coverUrl", v)} />
              </div>
            </div>

            {/* Business Bio / Description */}
            <div className="space-y-2 text-sm">
              <label htmlFor="biz-bio" className="font-semibold text-foreground flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                <span>Professional Bio & Service Standards</span>
              </label>
              <textarea
                id="biz-bio"
                rows={5}
                value={profile.bio}
                onChange={(e) => handleInputChange("bio", e.target.value)}
                placeholder="Describe your expertise, certifications, guarantee, and commitment to quality..."
                className="w-full p-4 rounded-2xl border border-input bg-background text-sm leading-relaxed focus:ring-1 focus:ring-primary outline-hidden"
              />
              <span className="text-xs text-muted-foreground block text-right">
                {profile.bio.length} characters
              </span>
            </div>

            {/* Form Footer */}
            <div className="flex items-center justify-end gap-3">
              <Button
                type="submit"
                disabled={isSaving}
                className="text-sm rounded-xl font-semibold gap-2 h-11 px-6"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Business Details</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        )}

        {/* Tab 2: Locations & Service Hours */}
        {activeTab === "contact" && (
          <form
            onSubmit={(e) => handleSaveProfile(e)}
            className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-6"
          >
            <div className="space-y-1 border-b border-border/60 pb-4">
              <h3 className="text-lg font-bold text-foreground">
                Contact, Location & Operating Hours
              </h3>
              <p className="text-sm text-muted-foreground">
                Configure your dispatch address, customer phone numbers, and active service zones.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              {/* Primary Phone */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  <span>Primary Business Phone</span>
                </label>
                <Input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="+880 1812-345678"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* WhatsApp Number */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-emerald-500" />
                  <span>WhatsApp / Direct Support Hotline</span>
                </label>
                <Input
                  type="text"
                  value={profile.whatsapp}
                  onChange={(e) => handleInputChange("whatsapp", e.target.value)}
                  placeholder="+880 1712-345678"
                  className="rounded-xl h-12 text-sm"
                />
              </div>

              {/* Business Email */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  <span>Official Business Email</span>
                </label>
                <Input
                  type="email"
                  value={profile.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="contact@example.com"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* City */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span>Primary City / Division</span>
                </label>
                <Input
                  type="text"
                  value={profile.city}
                  onChange={(e) => handleInputChange("city", e.target.value)}
                  placeholder="e.g. Dhaka"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* Full Address */}
              <div className="space-y-1.5 md:col-span-2">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  <span>Workshop / Physical Office Address</span>
                </label>
                <Input
                  type="text"
                  value={profile.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder="House #, Road #, Area, City"
                  className="rounded-xl h-12 text-sm"
                  required
                />
              </div>

              {/* Operating Days */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  <span>Working Days</span>
                </label>
                <Input
                  type="text"
                  value={profile.workingDays}
                  onChange={(e) => handleInputChange("workingDays", e.target.value)}
                  placeholder="e.g. Saturday - Thursday"
                  className="rounded-xl h-12 text-sm"
                />
              </div>

              {/* Operating Hours */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>Working Hours</span>
                </label>
                <Input
                  type="text"
                  value={profile.workingHours}
                  onChange={(e) => handleInputChange("workingHours", e.target.value)}
                  placeholder="e.g. 09:00 AM - 08:00 PM"
                  className="rounded-xl h-12 text-sm"
                />
              </div>
            </div>

            {/* Service Coverage Areas Pill Tags */}
            <div className="space-y-3 border-t border-border/60 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-foreground">
                    Service Coverage Areas ({profile.serviceAreas.length})
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Areas and neighborhoods where your technicians provide on-site services.
                  </p>
                </div>
              </div>

              {/* Add New Area Input */}
              <div className="flex gap-2 max-w-md">
                <Input
                  type="text"
                  value={newAreaInput}
                  onChange={(e) => setNewAreaInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddArea();
                    }
                  }}
                  placeholder="Type an area name (e.g. Mirpur DOHS) & press Add"
                  className="rounded-xl h-11 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddArea}
                  className="rounded-xl h-11 text-sm gap-1 shrink-0 px-5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Area</span>
                </Button>
              </div>

              {/* Active Area Tags */}
              <div className="flex flex-wrap gap-2 pt-1">
                {profile.serviceAreas.map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-xs font-semibold"
                  >
                    <span>{area}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveArea(area)}
                      className="text-primary/70 hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5 transition-colors"
                      title={`Remove ${area}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Form Footer */}
            <div className="border-t border-border/60 pt-4 flex items-center justify-end gap-3">
              <Button
                type="submit"
                disabled={isSaving}
                className="text-sm rounded-xl font-semibold gap-2 h-11 px-6"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Locations & Hours</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        )}

        {/* Tab 3: Payout & Banking Details */}
        {activeTab === "payout" && (
          <form
            onSubmit={(e) => handleSaveProfile(e)}
            className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-6"
          >
            <div className="space-y-1 border-b border-border/60 pb-4">
              <h3 className="text-lg font-bold text-foreground">
                Payout & Settlement Accounts
              </h3>
              <p className="text-xs text-muted-foreground">
                All earnings from completed customer bookings are disbursed to your registered payout account.
              </p>
            </div>

            {/* Payout Method Selection */}
            <div className="space-y-2 text-xs">
              <label className="font-semibold text-foreground">Preferred Payout Method</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "bank", label: "Direct Bank Transfer", desc: "Commercial Bank Account" },
                  { id: "bkash", label: "bKash Merchant / Personal", desc: "Instant MFS Payout" },
                  { id: "nagad", label: "Nagad Financial", desc: "Postal MFS Service" },
                ].map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() =>
                      handleInputChange("payoutMethod", method.id as ProviderProfileData["payoutMethod"])
                    }
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      profile.payoutMethod === method.id
                        ? "border-primary bg-primary/5 shadow-2xs ring-1 ring-primary"
                        : "border-border/70 bg-card hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-foreground text-xs">{method.label}</span>
                      {profile.payoutMethod === method.id && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{method.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bank Form Fields */}
            {profile.payoutMethod === "bank" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm pt-2">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Bank Name</label>
                  <Input
                    type="text"
                    value={profile.bankName}
                    onChange={(e) => handleInputChange("bankName", e.target.value)}
                    placeholder="e.g. City Bank Limited, BRAC Bank"
                    className="rounded-xl h-12 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Account Holder Name</label>
                  <Input
                    type="text"
                    value={profile.accountName}
                    onChange={(e) => handleInputChange("accountName", e.target.value)}
                    placeholder="Must match Trade License or NID name"
                    className="rounded-xl h-12 text-sm"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Account Number</label>
                  <Input
                    type="text"
                    value={profile.accountNumber}
                    onChange={(e) => handleInputChange("accountNumber", e.target.value)}
                    placeholder="e.g. 2104-5891-2300-1"
                    className="rounded-xl h-12 text-sm font-mono"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Branch Name</label>
                  <Input
                    type="text"
                    value={profile.branchName}
                    onChange={(e) => handleInputChange("branchName", e.target.value)}
                    placeholder="e.g. Gulshan Avenue Branch"
                    className="rounded-xl h-12 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Routing Number</label>
                  <Input
                    type="text"
                    value={profile.routingNumber}
                    onChange={(e) => handleInputChange("routingNumber", e.target.value)}
                    placeholder="9-digit routing code"
                    className="rounded-xl h-12 text-sm font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm pt-2">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">
                    {profile.payoutMethod === "bkash" ? "bKash" : "Nagad"} Wallet Number
                  </label>
                  <Input
                    type="text"
                    value={profile.accountNumber}
                    onChange={(e) => handleInputChange("accountNumber", e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="rounded-xl h-12 text-sm font-mono"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Registered Account Name</label>
                  <Input
                    type="text"
                    value={profile.accountName}
                    onChange={(e) => handleInputChange("accountName", e.target.value)}
                    placeholder="Account owner full name"
                    className="rounded-xl h-12 text-sm"
                    required
                  />
                </div>
              </div>
            )}

            {/* Payout Security Notice */}
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex items-start gap-3 text-xs">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="font-bold text-foreground">Automated Weekly Settlements</span>
                <p className="text-muted-foreground leading-relaxed">
                  ServiceHub disburses your earnings every Tuesday and Thursday directly to your chosen payout method with zero withdrawal fee.
                </p>
              </div>
            </div>

            {/* Form Footer */}
            <div className="border-t border-border/60 pt-4 flex items-center justify-end gap-3">
              <Button
                type="submit"
                disabled={isSaving}
                className="text-sm rounded-xl font-semibold gap-2 h-11 px-6"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Payout Settings</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        )}

        {/* Tab 4: Credentials, Security & Alerts */}
        {activeTab === "security" && (
          <div className="space-y-6">
            
            {/* Government ID & Trade License Verification Card */}
            <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-5">
              <div className="space-y-1 border-b border-border/60 pb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-foreground">
                    Legal Credentials & Verification Badges
                  </h3>
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    Verified
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Verified providers receive 4x more customer bookings and top placement in search.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" />
                      <span>National ID Card (NID)</span>
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Approved
                    </span>
                  </div>
                  <Input
                    type="text"
                    value={profile.nidNumber}
                    onChange={(e) => handleInputChange("nidNumber", e.target.value)}
                    className="rounded-xl h-11 text-sm font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Verified by Election Commission BD database.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/60 bg-muted/20 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-primary" />
                      <span>City Corporation Trade License</span>
                    </span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>
                  <Input
                    type="text"
                    value={profile.tradeLicense}
                    onChange={(e) => handleInputChange("tradeLicense", e.target.value)}
                    className="rounded-xl h-11 text-sm font-mono"
                  />
                  <p className="text-xs text-muted-foreground">
                    Valid trade permit for commercial appliances & repair services.
                  </p>
                </div>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-5">
              <div className="space-y-1 border-b border-border/60 pb-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" />
                  <span>Order Alert Channels</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  Choose how you want to be notified when a new customer books your services.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  {
                    key: "whatsappAlerts" as const,
                    title: "WhatsApp Instant Alerts",
                    desc: "Receive real-time order bookings and customer notes straight to your WhatsApp hotline.",
                    enabled: profile.whatsappAlerts,
                  },
                  {
                    key: "smsNotifications" as const,
                    title: "SMS Notifications",
                    desc: "Get an instant SMS on your primary phone whenever a new job is confirmed or cancelled.",
                    enabled: profile.smsNotifications,
                  },
                  {
                    key: "emailNotifications" as const,
                    title: "Email Summaries & Invoices",
                    desc: "Receive comprehensive order receipts, customer ratings, and weekly payout statements.",
                    enabled: profile.emailNotifications,
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-border/60 bg-muted/20"
                  >
                    <div className="space-y-0.5 pr-4">
                      <span className="font-bold text-foreground block">{item.title}</span>
                      <p className="text-muted-foreground text-[11px]">{item.desc}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInputChange(item.key, !item.enabled)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                        item.enabled ? "bg-primary" : "bg-muted-foreground/30"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                          item.enabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Change Account Password */}
            <form
              onSubmit={handleUpdatePassword}
              className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs space-y-5"
            >
              <div className="space-y-1 border-b border-border/60 pb-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-primary" />
                  <span>Change Password</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ensure your account is protected with a strong and secure password.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Current Password</label>
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="rounded-xl h-12 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">New Password</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="rounded-xl h-12 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Confirm New Password</label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="rounded-xl h-12 text-sm"
                  />
                </div>
              </div>

              <div className="border-t border-border/60 pt-4 flex items-center justify-end">
                <Button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="text-sm rounded-xl font-semibold gap-2 h-11 px-6"
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Update Password</span>
                    </>
                  )}
                </Button>
              </div>
            </form>

          </div>
        )}

          </div>
        </div>

      </div>
    </div>
  );
}
