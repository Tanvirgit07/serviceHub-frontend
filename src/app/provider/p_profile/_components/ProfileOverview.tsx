"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircle, Check, Circle, Clock, ExternalLink, FileCheck2, FileText, ShieldCheck, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/data/provider/useStored";
import { cn } from "@/lib/utils";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import { stripHtml } from "@/lib/richText";
import { DOCUMENT_TYPES, REQUIRED_DOCUMENT_TYPES } from "@/features/business/adapter";
import { useBusiness } from "@/features/business/hooks";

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

/** Live mode: completeness is computed from the real business; the verification banner and documents live in the profile page itself. */
function ProfileOverviewLive() {
  const { data: b } = useBusiness();
  const completeness = useMemo(() => {
    if (!b) return null;
    const checks: [string, boolean][] = [
      ["Business description", stripHtml(b.description).length > 20],
      ["Logo", !!b.logoUrl],
      ["Cover photo", !!b.coverUrl],
      ["Phone number", !!b.phone],
      ["Business address", !!b.address],
      ["Service category", !!b.category],
      ["Service areas", b.serviceAreas.length > 0],
      ...REQUIRED_DOCUMENT_TYPES.map((t): [string, boolean] => [DOCUMENT_TYPES.find((d) => d.value === t)?.label ?? t, b.documents.some((d) => d.type === t)]),
    ];
    const done = checks.filter(([, ok]) => ok).length;
    return { pct: Math.round((done / checks.length) * 100), done, total: checks.length, items: checks, missing: checks.filter(([, ok]) => !ok) };
  }, [b]);
  if (!completeness) return null;
  const R = 52; const C = 2 * Math.PI * R;
  return (
    <section className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs">
      <h3 className="text-lg font-bold text-foreground">Profile completeness</h3>
      <p className="mt-0.5 text-sm text-muted-foreground">{completeness.done} of {completeness.total} steps done</p>
      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" className="stroke-muted" />
            <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary transition-all duration-700" strokeDasharray={C} strokeDashoffset={C - (C * completeness.pct) / 100} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-extrabold text-foreground">{completeness.pct}%</span><span className="text-xs text-muted-foreground">complete</span></div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-relaxed text-muted-foreground">{completeness.missing.length ? "Finish the remaining steps to build trust and get more bookings." : "Great job! Your profile is complete and ready for customers."}</p>
          <ul className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {completeness.items.map(([label, ok]) => (
              <li key={label} className={cn("flex items-center gap-2.5 text-sm", ok ? "text-foreground" : "text-muted-foreground")}>
                <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", ok ? "bg-emerald-500 text-white" : "border border-border text-muted-foreground")}>{ok ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2" />}</span>
                <span className="truncate">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default function ProfileOverview() {
  return USE_BACKEND_BUSINESS ? <ProfileOverviewLive /> : <ProfileOverviewDummy />;
}

function ProfileOverviewDummy() {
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
    return { pct: Math.round((done / checks.length) * 100), done, total: checks.length, items: checks, missing: checks.filter(([, ok]) => !ok).map(([l]) => l) };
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

  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="grid items-stretch gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
      <input ref={fileRef} type="file" accept=".pdf,image/*" className="hidden" onChange={onFile} />

      {/* Profile completeness */}
      <section className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-foreground">Profile completeness</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{completeness.done} of {completeness.total} steps done</p>
          </div>
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
            <Link href="/providers/pro-1" target="_blank"><ExternalLink className="h-3.5 w-3.5" />Public profile</Link>
          </Button>
        </div>

        <div className="mt-6 flex items-center gap-6">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" className="stroke-muted" />
              <circle cx="60" cy="60" r={R} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-primary transition-all duration-700" strokeDasharray={C} strokeDashoffset={C - (C * completeness.pct) / 100} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-foreground">{completeness.pct}%</span>
              <span className="text-xs text-muted-foreground">complete</span>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {completeness.missing.length ? "Finish the remaining steps to build trust and get more bookings." : "Great job! Your profile is complete and ready for customers."}
          </p>
        </div>

        <ul className="mt-6 grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
          {completeness.items.map(([label, ok]) => (
            <li key={label} className={cn("flex items-center gap-2.5 text-sm", ok ? "text-foreground" : "text-muted-foreground")}>
              <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", ok ? "bg-emerald-500 text-white" : "border border-border text-muted-foreground")}>
                {ok ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2" />}
              </span>
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Verification */}
      <section className={cn("rounded-3xl border p-6 shadow-2xs", b.tone)}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", b.iconTone)}><Icon className="h-6 w-6" /></span>
            <div>
              <h3 className="text-lg font-bold text-foreground">{b.title}</h3>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{b.text}</p>
              {v.status === "REJECTED" && <p className="mt-2 text-sm font-medium text-rose-600">Reason: {v.rejectReason || "Document image is unclear."}</p>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
            <span>Demo state</span>
            <Select value={v.status} onValueChange={(val) => setV((p) => ({ ...p, status: val as VStatus, rejectReason: val === "REJECTED" ? "Trade licence image is unclear." : undefined }))}>
              <SelectTrigger aria-label="Demo verification state" className="h-9 w-[130px] rounded-xl bg-card text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="VERIFIED">Verified</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-wider text-muted-foreground">Required documents</p>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {DOCS.map((d) => (
            <li key={d.key} className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4">
              <div className="flex items-start gap-3">
                <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", v.docs[d.key] ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground")}>
                  {v.docs[d.key] ? <FileCheck2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{d.label}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground" title={v.docs[d.key] ?? d.hint}>{v.docs[d.key] ?? d.hint}</p>
                </div>
              </div>
              <Button variant="outline" className="h-10 w-full gap-2 rounded-xl text-sm" onClick={() => { setTarget(d.key); fileRef.current?.click(); }}>
                <Upload className="h-4 w-4" />{v.docs[d.key] ? "Replace file" : "Upload file"}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
