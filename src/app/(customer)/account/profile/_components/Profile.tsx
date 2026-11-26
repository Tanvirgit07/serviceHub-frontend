"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { BadgeCheck, Camera, Heart, Mail, ShoppingBag, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { getStoredOrders } from "@/data/ordersData";
import {
  CURRENT_CUSTOMER, INITIAL_MY_REVIEWS, formatDate, getFavoriteIds, getInitials, readStorage, writeStorage,
} from "@/data/customerData";

const KEY = "servicehub_customer_profile_v1";

interface ProfileData { name: string; email: string; phone: string; city: string; bio: string; avatar: string }

export default function Profile() {
  const { data: session } = useSession();
  const [data, setData] = useState<ProfileData>({
    name: CURRENT_CUSTOMER.name, email: CURRENT_CUSTOMER.email, phone: CURRENT_CUSTOMER.phone,
    city: CURRENT_CUSTOMER.city, bio: CURRENT_CUSTOMER.bio, avatar: CURRENT_CUSTOMER.avatar,
  });
  const [draft, setDraft] = useState<ProfileData>(data);
  const [editing, setEditing] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileData, string>>>({});
  const [stats, setStats] = useState({ orders: 0, reviews: 0, favorites: 0 });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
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
    if (!/^\S+@\S+\.\S+$/.test(draft.email)) e.email = "Enter a valid email";
    if (!/^[+\d][\d\s-]{6,}$/.test(draft.phone.trim())) e.phone = "Enter a valid phone number";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = () => {
    if (!validate()) return;
    setData(draft);
    writeStorage(KEY, draft);
    setEditing(false);
    toast.success("Profile updated");
  };

  const cancel = () => { setDraft(data); setErrors({}); setEditing(false); };

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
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
      <Input id={`pf-${k}`} value={draft[k]} disabled={!editing} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} {...props} />
      {errors[k] && <p className="text-[11px] text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <DashboardPage>
      <PageHeader title="My Profile" description="Manage your personal information." />

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="h-24 bg-gradient-to-r from-primary via-primary/80 to-red-500/70" />
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:px-6">
          <div className="relative -mt-12 w-fit">
            <Avatar className="h-24 w-24 border-4 border-card shadow-md">
              <AvatarImage src={data.avatar} alt={data.name} />
              <AvatarFallback className="text-xl font-bold">{getInitials(data.name)}</AvatarFallback>
            </Avatar>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
            <button
              onClick={() => fileRef.current?.click()}
              aria-label="Change photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow transition-transform hover:scale-105"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold">{data.name}</h2>
            <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground"><Mail className="h-3.5 w-3.5" />{data.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="success"><BadgeCheck className="h-3 w-3" />Email verified</Badge>
              <Badge variant="muted">Member since {formatDate(CURRENT_CUSTOMER.memberSince, { month: "short", year: "numeric" })}</Badge>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total orders", value: stats.orders, icon: ShoppingBag, tone: "bg-blue-500/10 text-blue-600" },
          { label: "Reviews written", value: stats.reviews, icon: Star, tone: "bg-amber-500/10 text-amber-600" },
          { label: "Saved favorites", value: stats.favorites, icon: Heart, tone: "bg-rose-500/10 text-rose-600" },
        ].map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.tone}`}><s.icon className="h-5 w-5" /></div>
            <div>
              <p className="text-2xl font-bold leading-none">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold">Personal information</h2>
          {!editing && <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Edit profile</Button>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("name", "Full name")}
          {field("email", "Email address", { type: "email" })}
          {field("phone", "Phone number", { type: "tel" })}
          {field("city", "City")}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pf-bio">About me</Label>
            <Textarea id="pf-bio" value={draft.bio} disabled={!editing} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          </div>
        </div>
        {editing && (
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={cancel}>Cancel</Button>
            <Button onClick={save}>Save changes</Button>
          </div>
        )}
      </section>
    </DashboardPage>
  );
}
