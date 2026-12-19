"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { BadgeCheck, Camera, Heart, Loader2, Mail, ShoppingBag, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { getStoredOrders } from "@/data/ordersData";
import { USE_BACKEND_ACCOUNT } from "@/lib/flags";
import { useMe, useUpdateMe, useUploadAvatar } from "@/features/account/hooks";
import {
  CURRENT_CUSTOMER, INITIAL_MY_REVIEWS, formatDate, getFavoriteIds, getInitials, readStorage, writeStorage,
} from "@/data/customerData";

const KEY = "servicehub_customer_profile_v1";

interface ProfileData { name: string; email: string; phone: string; city: string; bio: string; avatar: string }

export default function Profile() {
  const { data: session } = useSession();
  const [data, setData] = useState<ProfileData>({
    name: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.name,
    email: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.email,
    phone: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.phone,
    city: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.city,
    bio: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.bio,
    avatar: USE_BACKEND_ACCOUNT ? "" : CURRENT_CUSTOMER.avatar,
  });
  const [draft, setDraft] = useState<ProfileData>(data);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileData, string>>>({});
  const [stats, setStats] = useState({ orders: 0, reviews: 0, favorites: 0 });
  const fileRef = useRef<HTMLInputElement>(null);

  // Real backend (NEXT_PUBLIC_USE_BACKEND_ACCOUNT=true): name / phone / photo come from GET /me
  const me = useMe();
  const updateMe = useUpdateMe();
  const uploadAvatar = useUploadAvatar();
  const meData = me.data;
  const memberSince = USE_BACKEND_ACCOUNT && meData ? meData.createdAt : CURRENT_CUSTOMER.memberSince;

  useEffect(() => {
    if (!USE_BACKEND_ACCOUNT || !meData) return;
    const next: ProfileData = { name: meData.name, email: meData.email, phone: meData.phone ?? "", city: "", bio: "", avatar: meData.avatarUrl ?? "" };
    setData(next);
    setDraft(next);
  }, [meData]);

  useEffect(() => {
    if (USE_BACKEND_ACCOUNT) {
      setStats({
        orders: getStoredOrders().length,
        reviews: readStorage("servicehub_my_reviews_v1", INITIAL_MY_REVIEWS).length,
        favorites: getFavoriteIds().length,
      });
      return;
    }
    const saved = readStorage<ProfileData | null>(KEY, null);
    const base: ProfileData = saved ?? {
      ...data,
      name: session?.user?.name || data.name,
      email: session?.user?.email || data.email,
      avatar: (session?.user?.image as string | undefined) || data.avatar,
    };
    setData(base);
    setDraft(base);
    setStats({
      orders: getStoredOrders().length,
      reviews: readStorage("servicehub_my_reviews_v1", INITIAL_MY_REVIEWS).length,
      favorites: getFavoriteIds().length,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const validate = () => {
    const e: typeof errors = {};
    if (draft.name.trim().length < 2) e.name = "Enter your full name";
    if (!USE_BACKEND_ACCOUNT && !/^\S+@\S+\.\S+$/.test(draft.email)) e.email = "Enter a valid email";
    if (USE_BACKEND_ACCOUNT ? draft.phone.trim() !== "" && !/^[+\d][\d\s-]{6,}$/.test(draft.phone.trim()) : !/^[+\d][\d\s-]{6,}$/.test(draft.phone.trim())) e.phone = "Enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = () => {
    if (!validate()) return;
    if (USE_BACKEND_ACCOUNT) {
      updateMe.mutate({ name: draft.name.trim(), phone: draft.phone.trim() || null }, { onSuccess: () => setEditing(false) });
      return;
    }
    setData(draft);
    writeStorage(KEY, draft);
    setEditing(false);
    toast.success("Profile updated");
  };

  const cancel = () => { setDraft(data); setErrors({}); setEditing(false); };

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (USE_BACKEND_ACCOUNT) {
      e.target.value = "";
      if (!f.type.startsWith("image/")) return toast.error("Please choose an image file.");
      if (f.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB.");
      uploadAvatar.mutate(f);
      return;
    }
    if (f.size > 2 * 1024 * 1024) return toast.error("Image must be under 2MB.");
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      const next = { ...data, avatar: url };
      setData(next); setDraft((d) => ({ ...d, avatar: url }));
      writeStorage(KEY, next);
      toast.success("Profile photo updated");
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  const field = (k: keyof ProfileData, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`pf-${k}`}>{label}</Label>
      <Input id={`pf-${k}`} value={draft[k]} disabled={!editing || (USE_BACKEND_ACCOUNT && k === "email")} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} {...props} />
      {errors[k] && <p className="text-[11px] text-destructive">{errors[k]}</p>}
    </div>
  );

  if (USE_BACKEND_ACCOUNT && me.isLoading) {
    return <AccountPage><PageHeader title="My Profile" description="Manage your personal information." /><div className="h-64 animate-pulse rounded-xl bg-muted" /></AccountPage>;
  }
  if (USE_BACKEND_ACCOUNT && me.isError) {
    return (
      <AccountPage>
        <PageHeader title="My Profile" description="Manage your personal information." />
        <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-8 text-center">
          <p className="font-semibold">We couldn&apos;t load your profile</p>
          <p className="mt-1 text-sm text-muted-foreground">{(me.error as Error)?.message}</p>
          <Button variant="outline" className="mt-4" onClick={() => me.refetch()}>Try again</Button>
        </div>
      </AccountPage>
    );
  }

  return (
    <AccountPage>
      <PageHeader title="My Profile" description="Manage your personal information." />

      <section className="overflow-hidden rounded-xl border border-border/80 bg-card">
        {/* Cover banner */}
        <div className="flex h-44 w-full items-center justify-center border-b border-border/60 bg-muted/40 sm:h-52">
          <span className="text-xs font-medium text-muted-foreground">No cover image</span>
        </div>

        {/* Profile avatar & details */}
        <div className="px-5 pb-6 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
              <div className="relative z-10 -mt-12 w-fit sm:-mt-14">
                <Avatar className="h-24 w-24 rounded-full border-4 border-card bg-background ring-1 ring-border/50 sm:h-28 sm:w-28">
                  {data.avatar && (
                    <AvatarImage src={data.avatar} alt={data.name} className="rounded-full object-cover" />
                  )}
                  <AvatarFallback className="rounded-full bg-muted text-2xl font-bold tracking-wider text-foreground">
                    {(() => {
                      const parts = data.name.trim().split(/\s+/).filter(Boolean);
                      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
                      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
                      return getInitials(data.name);
                    })()}
                  </AvatarFallback>
                </Avatar>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Change photo"
                  title="Change profile photo"
                  className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted"
                >
                  {uploadAvatar.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="min-w-0 pt-1 sm:pb-1">
                <h2 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">{data.name}</h2>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{data.email}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Badge variant="success" className="gap-1 rounded-md px-2 py-0.5 text-[11px]">
                    <BadgeCheck className="h-3 w-3" />
                    Email verified
                  </Badge>
                  <Badge variant="muted" className="rounded-md px-2 py-0.5 text-[11px]">
                    Member since {formatDate(memberSince, { month: "short", year: "numeric" })}
                  </Badge>
                </div>
              </div>
            </div>

            {!editing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
                className="h-9 w-fit shrink-0 rounded-lg border-border/80 px-4 text-xs font-semibold shadow-none sm:mb-1"
              >
                Edit profile
              </Button>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {[
          { label: "Total orders", value: stats.orders, icon: ShoppingBag, tone: "bg-blue-500/10 text-blue-600" },
          { label: "Reviews written", value: stats.reviews, icon: Star, tone: "bg-amber-500/10 text-amber-600" },
          { label: "Saved favorites", value: stats.favorites, icon: Heart, tone: "bg-rose-500/10 text-rose-600" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold leading-none tabular-nums">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-xl border border-border/80 bg-card p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between border-b border-border/60 pb-4">
          <div>
            <h2 className="text-base font-bold text-foreground">Personal information</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Update your contact details used for bookings.</p>
          </div>
          {!editing && (
            <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs font-semibold shadow-none sm:hidden" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("name", "Full name")}
          {field("email", "Email address", { type: "email" })}
          {field("phone", "Phone number", { type: "tel" })}
          {!USE_BACKEND_ACCOUNT && field("city", "City")}
          {!USE_BACKEND_ACCOUNT && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pf-bio">About me</Label>
              <Textarea id="pf-bio" value={draft.bio} disabled={!editing} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
            </div>
          )}
        </div>
        {editing && (
          <div className="mt-5 flex justify-end gap-2 border-t border-border/60 pt-4">
            <Button variant="outline" className="rounded-lg" onClick={cancel}>Cancel</Button>
            <Button
              onClick={save}
              disabled={USE_BACKEND_ACCOUNT && updateMe.isPending}
              className="rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
            >
              {USE_BACKEND_ACCOUNT && updateMe.isPending ? <><Loader2 className="mr-1.5 h-4 w-4 animate-spin" />Saving…</> : "Save changes"}
            </Button>
          </div>
        )}
      </section>
    </AccountPage>
  );
}
