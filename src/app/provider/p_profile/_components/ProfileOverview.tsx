"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Clock, ExternalLink, FileCheck2, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStored } from "@/data/provider/useStored";
import { cn } from "@/lib/utils";

type VStatus = "VERIFIED" | "PENDING" | "REJECTED";
interface Verification { status: VStatus; docs: Record<"tradeLicense" | "nid" | "tin", string | null>; rejectReason?: string }

const KEY = "servicehub_provider_verification_v1";
const INITIAL: Verification = { status: "VERIFIED", docs: { tradeLicense: "trade-licence-2026.pdf", nid: "owner-nid.pdf", tin: "tin-certificate.pdf" } };
const DOCS: { key: keyof Verification["docs"]; label: string; hint: string }[] = [
  { key: "tradeLicense", label: "Trade licence", hint: "Valid city corporation trade licence" },
  { key: "nid", label: "Owner NID", hint: "Front & back of national ID" },
  { key: "tin", label: "TIN certificate", hint: "Business or personal TIN" },
];
const PROFILE_KEY = "servicehub_provider_profile_v1";

const BANNER = {
  VERIFIED: { icon: ShieldCheck, tone: "border-emerald-500/25 bg-emerald-500/5", iconTone: "bg-emerald-500/15 text-emerald-600", title: "Your business is verified", text: "Customers see a verified badge on your profile and services. Verified providers receive more bookings." },
  PENDING: { icon: Clock, tone: "border-amber-500/25 bg-amber-500/5", iconTone: "bg-amber-500/15 text-amber-600", title: "Verification in review", text: "We are reviewing your documents. This usually takes up to 2 business days." },
  REJECTED: { icon: AlertCircle, tone: "border-rose-500/25 bg-rose-500/5", iconTone: "bg-rose-500/15 text-rose-600", title: "Verification needs attention", text: "Some documents could not be verified. Upload clear copies and resubmit." },
} as const;

export default function ProfileOverview() {
  const [v, setV] = useStored<Verification>(KEY, INITIAL);
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<keyof Verification["docs"] | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(PROFILE_KEY); if (raw) setProfile(JSON.parse(raw)); } catch { /* ignore */ }
  }, []);

  const completeness = useMemo(() => {
    const checks: [string, boolean][] = [
      ["Business description", String(profile.bio ?? "x").trim().length > 20],
      ["Logo / avatar", !!(profile.avatarUrl ?? "x")],
      ["Cover photo", !!(profile.coverUrl ?? "x")],
      ["Phone number", !!(profile.phone ?? "x")],
      ["Business address", !!(profile.address ?? "x")],
      ["Service areas", Array.isArray(profile.serviceAreas) ? profile.serviceAreas.length > 0 : true],
      ["Payout details", !!(profile.accountNumber ?? "x")],
      ...DOCS.map((d): [string, boolean] => [d.label, !!v.docs[d.key]]),
    ];
    const done = checks.filter(([, ok]) => ok).length;
    return { pct: Math.round((done / checks.length) * 100), missing: checks.filter(([, ok]) => !ok).map(([l]) => l) };
  }, [profile, v.docs]);

  const b = BANNER[v.status]; const Icon = b.icon;

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f && target) {
      setV((p) => ({ status: "PENDING", docs: { ...p.docs, [target]: f.name } }));
      toast.success(`${f.name} uploaded — sent for review`);
    }
    e.target.value = ""; setTarget(null);
  };

  const logo = String(profile.avatarUrl || "https://i.pravatar.cc/150?img=11");
  const cover = String(profile.coverUrl || "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1600&auto=format&fit=crop");

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-6 pt-6">
      <input ref={fileRef} type="file" accept=".pdf,image/*" className="hidden" onChange={onFile} />

      {/* Cover + logo + completeness */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="relative h-36 sm:h-44"><img src={cover} alt="Cover" className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" /></div>
        <div className="flex flex-col gap-5 px-5 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="-mt-10 flex items-end gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="Logo" className="h-20 w-20 rounded-2xl border-4 border-card bg-muted object-cover shadow-md" />
            <div className="pb-1">
              <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">{String(profile.businessName || "Tanvir Cooling Solutions")}</h2>{v.status === "VERIFIED" && <Badge variant="success"><ShieldCheck className="h-3 w-3" />Verified</Badge>}</div>
              <p className="text-xs text-muted-foreground">How customers see you on the marketplace</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-1.5 self-start rounded-xl lg:self-auto"><Link href="/providers/pro-1" target="_blank"><ExternalLink className="h-3.5 w-3.5" />View public profile</Link></Button>
        </div>
        <div className="border-t border-border/60 px-5 py-4">
          <div className="flex items-center justify-between text-xs"><span className="font-semibold">Profile completeness</span><span className="font-bold text-primary">{completeness.pct}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completeness.pct}%` }} /></div>
          <p className="mt-2 text-[11px] text-muted-foreground">{completeness.missing.length ? `Still missing: ${completeness.missing.join(", ")}` : "Great — your profile is complete."}</p>
        </div>
      </div>

      {/* Verification */}
      <div className={cn("rounded-2xl border p-5", b.tone)}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", b.iconTone)}><Icon className="h-5 w-5" /></span>
            <div><h3 className="text-sm font-bold">{b.title}</h3><p className="mt-0.5 max-w-xl text-xs text-muted-foreground">{b.text}</p>
              {v.status === "REJECTED" && <p className="mt-1 text-xs font-medium text-rose-600">Reason: {v.rejectReason || "Document image is unclear."}</p>}</div>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">Demo state
            <select value={v.status} onChange={(e) => setV((p) => ({ ...p, status: e.target.value as VStatus, rejectReason: e.target.value === "REJECTED" ? "Trade licence image is unclear." : undefined }))} className="h-7 rounded-md border border-input bg-background px-2 text-xs text-foreground">
              <option value="VERIFIED">Verified</option><option value="PENDING">Pending</option><option value="REJECTED">Rejected</option>
            </select>
          </label>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {DOCS.map((d) => (
            <li key={d.key} className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3">
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", v.docs[d.key] ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground")}>{v.docs[d.key] ? <FileCheck2 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}</span>
              <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{d.label}</p><p className="truncate text-[11px] text-muted-foreground">{v.docs[d.key] ?? d.hint}</p></div>
              <Button size="sm" variant="outline" className="h-8 gap-1 rounded-lg px-2.5 text-xs" onClick={() => { setTarget(d.key); fileRef.current?.click(); }}><Upload className="h-3.5 w-3.5" />{v.docs[d.key] ? "Replace" : "Upload"}</Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
