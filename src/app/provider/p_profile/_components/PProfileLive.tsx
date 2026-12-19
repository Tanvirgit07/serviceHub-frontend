"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle, Award, Briefcase, Building2, Camera, CheckCircle2, Clock, ExternalLink, FileText, History, KeyRound, Loader2, MapPin,
  MessageSquare, Phone, Plus, RefreshCw, Replace, Save, ShieldAlert, ShieldCheck, Trash2, Upload, Users, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/shared/RichTextEditor";
import RichText from "@/components/shared/RichText";
import { EmptyState } from "@/components/customer/EmptyState";
import { isRichTextEmpty } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { USE_BACKEND_ACCOUNT, USE_BACKEND_CATEGORIES } from "@/lib/flags";
import { useProviderCategories } from "@/features/categories/hooks";
import { useChangePassword } from "@/features/account/hooks";
import type { Business, BusinessDocument, BusinessInput, BusinessType, DocumentStatus, DocumentType, HistoryTone } from "@/features/business/api";
import { DOCUMENT_TYPES, checkUpload, documentLabel, formatBytes, missingDocuments } from "@/features/business/adapter";
import { useBusiness, useDeleteDocument, useSaveBusiness, useUploadDocument, useUploadImage } from "@/features/business/hooks";
import { useStripeConnect } from "@/features/provider-payments/useStripeConnect";
import { CreditCard } from "lucide-react";
import BusinessOnboardingWizard from "./BusinessOnboardingWizard";

const fmtDate = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }); };

const NO_CATEGORY = "none";
interface Form {
  businessType: BusinessType; businessName: string; description: string; phone: string; address: string; city: string; categoryId: string;
  nidNumber: string; tradeLicenseNumber: string;
  employees: string; experienceYears: string; serviceAreas: string[];
}
const toForm = (b: Business | null | undefined): Form => ({
  businessType: b?.businessType ?? "INDIVIDUAL",
  businessName: b?.businessName ?? "", description: b?.description ?? "", phone: b?.phone ?? "", address: b?.address ?? "", city: b?.city ?? "",
  nidNumber: b?.nidNumber ?? "", tradeLicenseNumber: b?.tradeLicenseNumber ?? "",
  categoryId: b?.category?.id ?? NO_CATEGORY, employees: b?.employees != null ? String(b.employees) : "", experienceYears: b?.experienceYears != null ? String(b.experienceYears) : "",
  serviceAreas: b?.serviceAreas ?? [],
});

/** Returns a friendly problem description, or null when the form can be saved. */
function validate(f: Form): string | null {
  const name = f.businessName.trim(); const phone = f.phone.trim(); const address = f.address.trim();
  if (name.length < 2 || name.length > 100) return "Business name must be between 2 and 100 characters.";
  if (phone.length < 6 || phone.length > 30) return "Please enter a phone number customers can call (6–30 characters).";
  if (address.length < 3 || address.length > 250) return "Please enter your business address (3–250 characters).";
  if (f.description.length > 8000) return "Your description is too long. Please shorten it a little.";
  if (f.serviceAreas.length > 40) return "You can add up to 40 service areas.";
  for (const [label, v, max] of [["Employees", f.employees, 100000], ["Experience", f.experienceYears, 100]] as const) {
    if (v.trim() && (!/^\d+$/.test(v.trim()) || Number(v) > max)) return `${label} must be a whole number${max === 100 ? " (years)" : ""}.`;
  }
  return null;
}
const toInput = (f: Form): BusinessInput => ({
  businessType: f.businessType,
  businessName: f.businessName.trim(), phone: f.phone.trim(), address: f.address.trim(),
  description: isRichTextEmpty(f.description) ? null : f.description,
  categoryId: f.categoryId === NO_CATEGORY ? null : f.categoryId,
  ...(f.nidNumber.trim() ? { nidNumber: f.nidNumber.trim() } : { nidNumber: null }),
  ...(f.tradeLicenseNumber.trim() ? { tradeLicenseNumber: f.tradeLicenseNumber.trim() } : { tradeLicenseNumber: null }),
  ...(f.city.trim() ? { city: f.city.trim() } : {}),
  ...(f.employees.trim() ? { employees: Number(f.employees) } : {}),
  ...(f.experienceYears.trim() ? { experienceYears: Number(f.experienceYears) } : {}),
  serviceAreas: f.serviceAreas,
});

const labelCls = "flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground";
const inputCls = "h-10 rounded-lg text-sm";

/* --------------------------- status banner ----------------------------- */
function StatusBanner({ b, onGoToDocuments }: { b: Business; onGoToDocuments: () => void }) {
  const latest = b.history[0];
  const noDocs = b.documents.length === 0;
  const { statusQ: stripeQ, connectMut, dashboardMut } = useStripeConnect(b.status === "VERIFIED");
  if (b.status === "VERIFIED") {
    return (
      <div className="space-y-3">
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600"><ShieldCheck className="h-6 w-6" /></span>
            <div>
              <h3 className="text-lg font-bold text-foreground">Verified</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Customers see a verified badge on your profile and services.{b.verifiedAt ? ` Verified on ${fmtDate(b.verifiedAt)}.` : ""} If you replace a document, we will review it again.</p>
            </div>
          </div>
          <Badge variant="success" className="w-fit shrink-0 rounded-md px-3 py-1 text-xs">Verified business</Badge>
        </div>
        {stripeQ.data?.configured && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600"><CreditCard className="h-5 w-5" /></span>
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {stripeQ.data.onboarded ? "Stripe Payout Account Connected ✓" : "Connect your Stripe account for automated payouts"}
                </h4>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {stripeQ.data.onboarded
                    ? "Your Stripe Express account is ready to receive automated card payouts."
                    : "Optional: link your Stripe account now to receive direct card payouts, or skip and set it up later anytime from your Account menu or Payouts page."}
                </p>
              </div>
            </div>
            {stripeQ.data.onboarded ? (
              <Button variant="outline" size="sm" disabled={dashboardMut.isPending} onClick={() => dashboardMut.mutate()} className="gap-1.5 rounded-lg">
                {dashboardMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
                Stripe Dashboard
              </Button>
            ) : (
              <Button size="sm" disabled={connectMut.isPending} onClick={() => connectMut.mutate()} className="gap-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700">
                {connectMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />}
                {stripeQ.data.connected ? "Continue Setup" : "Connect Stripe (Optional)"}
              </Button>
            )}
          </div>
        )}
      </div>
    );
  }
  const cfg = {
    PENDING: { icon: Clock, tone: "border-amber-500/25 bg-amber-500/5", iconTone: "bg-amber-500/15 text-amber-600", title: "Under review — usually 1–2 business days", text: noDocs ? "Your business is registered. Upload your documents so we can start the review." : "We are checking your documents. You do not need to do anything else right now." },
    REJECTED: { icon: AlertCircle, tone: "border-rose-500/25 bg-rose-500/5", iconTone: "bg-rose-500/15 text-rose-600", title: "Verification needs your attention", text: "We could not approve your business yet. Please read the note below, then upload clear, up-to-date copies of your documents." },
    SUSPENDED: { icon: ShieldAlert, tone: "border-amber-500/40 bg-amber-500/10", iconTone: "bg-amber-500/20 text-amber-700", title: "Your business is suspended", text: "Customers cannot book you while the suspension is active. Uploading documents will not lift it — please contact ServiceHub support if you think this is a mistake." },
  }[b.status];
  const Icon = cfg.icon;
  return (
    <div className={cn("rounded-xl border p-5", cfg.tone)} role="status">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", cfg.iconTone)}><Icon className="h-6 w-6" /></span>
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-foreground">{cfg.title}</h3>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{cfg.text}</p>
            {(b.status === "REJECTED" || b.status === "SUSPENDED") && latest && (
              <div className={cn("mt-3 rounded-xl border bg-card/70 p-3 text-sm", b.status === "REJECTED" ? "border-rose-500/30" : "border-amber-500/40")}>
                <p className={cn("text-xs font-bold uppercase tracking-wide", b.status === "REJECTED" ? "text-rose-600" : "text-amber-700")}>{b.status === "REJECTED" ? "Reason from our team" : "Reason"}</p>
                <p className="mt-0.5 font-semibold text-foreground">{latest.title}</p>
                {!isRichTextEmpty(latest.note) && <RichText html={latest.note} className="mt-1 text-muted-foreground" />}
              </div>
            )}
          </div>
        </div>
        {(b.status === "REJECTED" || (b.status === "PENDING" && noDocs)) && (
          <Button className="shrink-0 gap-2 rounded-xl" onClick={onGoToDocuments}><Upload className="h-4 w-4" />{b.status === "REJECTED" ? "Re-upload documents" : "Upload documents"}</Button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ documents ------------------------------ */
const DOC_BADGE: Record<DocumentStatus, { label: string; variant: "success" | "warning" | "danger" }> = {
  APPROVED: { label: "Approved", variant: "success" }, PENDING: { label: "In review", variant: "warning" }, REJECTED: { label: "Rejected", variant: "danger" },
};

function DocumentsCard({ b }: { b: Business }) {
  const upload = useUploadDocument();
  const remove = useDeleteDocument();
  const fileRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<DocumentType>(() => missingDocuments(b.documents)[0] ?? "TRADE_LICENSE");
  const [removing, setRemoving] = useState<BusinessDocument | null>(null);

  const pickFor = (t: DocumentType) => { setType(t); setTimeout(() => fileRef.current?.click(), 0); };
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = checkUpload(file, "document");
    if (problem) return void toast.error(problem);
    upload.mutate({ type, file });
  };
  const existing = b.documents.find((d) => d.type === type);

  return (
    <div className="space-y-5 rounded-xl border border-border/70 bg-card p-6">
      <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
      <div className="space-y-1 border-b border-border/60 pb-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-foreground"><FileText className="h-4 w-4 text-primary" />Verification documents</h3>
        <p className="text-sm text-muted-foreground">Upload a clear PDF or photo (JPG, PNG, WebP, up to 8 MB). Uploading the same type again replaces the old file.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full space-y-1.5 sm:max-w-xs">
          <label className="text-xs font-semibold text-foreground">Document type</label>
          <Select value={type} onValueChange={(v) => setType(v as DocumentType)}>
            <SelectTrigger aria-label="Document type" className={cn(inputCls, "px-4")}><SelectValue /></SelectTrigger>
            <SelectContent>{DOCUMENT_TYPES.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button className="h-12 gap-2 rounded-xl px-6" disabled={upload.isPending} onClick={() => fileRef.current?.click()}>
          {upload.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {upload.isPending ? "Uploading…" : existing ? "Choose a file to replace" : "Choose file & upload"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{DOCUMENT_TYPES.find((d) => d.value === type)?.hint}</p>

      {b.documents.length === 0 ? (
        <EmptyState icon={FileText} title="No documents yet" description="Upload your trade licence, NID and TIN certificate to get verified faster." className="py-10" />
      ) : (
        <ul className="space-y-3">
          {b.documents.map((d) => {
            const st = DOC_BADGE[d.status];
            return (
              <li key={d.id} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{documentLabel(d.type)}</p>
                    <p className="truncate text-xs text-muted-foreground" title={d.fileName}>{d.fileName} · {formatBytes(d.size)} · {fmtDate(d.uploadedAt)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={st.variant}>{st.label}</Badge>
                  <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-lg">
                    <a href={d.fileUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" />View</a>
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-lg" disabled={upload.isPending} onClick={() => pickFor(d.type)}><Replace className="h-3.5 w-3.5" />Replace</Button>
                  <Button variant="outline" size="sm" className="rounded-lg text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setRemoving(d)} aria-label={`Delete ${documentLabel(d.type)}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!removing} onOpenChange={(o) => !o && !remove.isPending && setRemoving(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete this document?</DialogTitle><DialogDescription>{removing ? `${documentLabel(removing.type)} (${removing.fileName}) will be removed. You can upload it again later.` : ""}</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={remove.isPending} onClick={() => setRemoving(null)}>Keep it</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => removing && remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}>
              {remove.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const TONE_DOT: Record<HistoryTone, string> = { INFO: "bg-blue-500", SUCCESS: "bg-emerald-500", WARNING: "bg-amber-500", DANGER: "bg-rose-500" };

function HistoryCard({ b }: { b: Business }) {
  return (
    <div className="space-y-5 rounded-xl border border-border/70 bg-card p-6">
      <div className="space-y-1 border-b border-border/60 pb-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-foreground"><History className="h-4 w-4 text-primary" />Verification history</h3>
        <p className="text-sm text-muted-foreground">Everything that happened with your verification, newest first.</p>
      </div>
      {b.history.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">Nothing here yet. Updates from our review team will appear here.</p>
      ) : (
        <ol className="space-y-5">
          {b.history.map((h, i) => (
            <li key={h.id} className="relative flex gap-4">
              {i < b.history.length - 1 && <span aria-hidden="true" className="absolute left-[5px] top-4 h-[calc(100%+12px)] w-px bg-border" />}
              <span className={cn("mt-1.5 h-3 w-3 shrink-0 rounded-full", TONE_DOT[h.tone])} />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{h.title}</p>
                <p className="text-xs text-muted-foreground">{h.by} · {fmtDate(h.createdAt)}</p>
                {!isRichTextEmpty(h.note) && <RichText html={h.note} className="mt-1 text-sm text-muted-foreground" />}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/* ------------------------------ password ------------------------------- */
function PasswordCard() {
  const change = useChangePassword();
  const [cur, setCur] = useState(""); const [next, setNext] = useState(""); const [again, setAgain] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cur || !next) return void toast.error("Please fill in your current and new password.");
    if (next.length < 6) return void toast.error("Your new password must be at least 6 characters.");
    if (next !== again) return void toast.error("The new passwords do not match.");
    change.mutate({ currentPassword: cur, newPassword: next }, { onSuccess: () => { setCur(""); setNext(""); setAgain(""); } });
  };
  return (
    <form onSubmit={submit} className="space-y-5 rounded-xl border border-border/70 bg-card p-6">
      <div className="space-y-1 border-b border-border/60 pb-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-foreground"><KeyRound className="h-4 w-4 text-primary" />Change password</h3>
        <p className="text-xs text-muted-foreground">Use a strong password that you do not use anywhere else.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
        {([["Current password", cur, setCur], ["New password", next, setNext], ["Confirm new password", again, setAgain]] as const).map(([l, v, set]) => (
          <div key={l} className="space-y-1.5"><label className="font-semibold text-foreground">{l}</label><Input type="password" value={v} onChange={(e) => set(e.target.value)} className={inputCls} autoComplete="off" /></div>
        ))}
      </div>
      <div className="flex justify-end border-t border-border/60 pt-4">
        <Button type="submit" disabled={change.isPending} className="h-11 gap-2 rounded-xl px-6 text-sm font-semibold">{change.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}Update password</Button>
      </div>
    </form>
  );
}

/* -------------------------------- page --------------------------------- */
type TabId = "business" | "contact" | "documents" | "security";

export default function PProfileLive({ overview }: { overview?: React.ReactNode }) {
  const q = useBusiness();
  const cats = useProviderCategories();
  const save = useSaveBusiness();
  const logo = useUploadImage("logo");
  const cover = useUploadImage("cover");
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<TabId>("business");
  const [form, setForm] = useState<Form>(toForm(null));
  const [areaInput, setAreaInput] = useState("");
  const biz = q.data ?? null;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Re-fill the form whenever the saved business changes (first load, after a save).
  useEffect(() => { setForm(toForm(biz)); }, [biz]);

  const categories = useMemo(() => (cats.data ?? []).filter((c) => c.status === "ACTIVE"), [cats.data]);
  const tabs = useMemo(() => [
    { id: "business" as const, label: "Business Details", hint: "Name, category, bio & photos", icon: Building2 },
    { id: "contact" as const, label: "Locations & Contact", hint: "Phone, address & service areas", icon: MapPin },
    { id: "documents" as const, label: "Documents & Verification", hint: "Upload papers, see history", icon: ShieldCheck },
    ...(USE_BACKEND_ACCOUNT ? [{ id: "security" as const, label: "Account Security", hint: "Change your password", icon: KeyRound }] : []),
  ], []);

  if (q.isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <div className="h-8 w-52 animate-pulse rounded bg-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-muted" />
        </div>
        <div className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="h-44 w-full animate-pulse bg-muted" />
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
            <div className="-mt-12 h-24 w-24 shrink-0 animate-pulse rounded-full border-4 border-card bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-48 animate-pulse rounded bg-muted" />
              <div className="h-4 w-64 animate-pulse rounded bg-muted" />
            </div>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card lg:col-span-2" />
          <div className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
        </div>
      </div>
    );
  }
  if (q.isError) return <div className="p-6"><EmptyState icon={AlertCircle} title="We could not load your business profile" description={q.error?.message || "Please check your connection and try again."} action={<Button onClick={() => q.refetch()} className="gap-2"><RefreshCw className="h-4 w-4" />Try again</Button>} /></div>;

  const addArea = () => {
    const v = areaInput.trim();
    if (!v) return;
    if (v.length > 60) return void toast.error("That area name is too long.");
    if (form.serviceAreas.some((a) => a.toLowerCase() === v.toLowerCase())) return void toast.error("This area is already in your list.");
    if (form.serviceAreas.length >= 40) return void toast.error("You can add up to 40 service areas.");
    set("serviceAreas", [...form.serviceAreas, v]);
    setAreaInput("");
  };

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const problem = validate(form);
    if (problem) return void toast.error(problem);
    save.mutate(toInput(form), { onSuccess: () => { if (!biz) toast.message("Next step: upload your documents so we can verify your business."); } });
  };

  const pickImage = (kind: "logo" | "cover") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const problem = checkUpload(file, "image");
    if (problem) return void toast.error(problem);
    (kind === "logo" ? logo : cover).mutate(file);
  };

  const categorySelect = USE_BACKEND_CATEGORIES ? (
    <Select value={form.categoryId} onValueChange={(v) => set("categoryId", v)} disabled={cats.isLoading}>
      <SelectTrigger aria-label="Primary service category" className={cn(inputCls, "px-4 font-medium")}><SelectValue placeholder={cats.isLoading ? "Loading categories…" : "Choose a category"} /></SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_CATEGORY}>No category yet</SelectItem>
        {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
        {biz?.category && !categories.some((c) => c.id === biz.category!.id) && <SelectItem value={biz.category.id}>{biz.category.name}</SelectItem>}
      </SelectContent>
    </Select>
  ) : <Input value={biz?.category?.name ?? "Not set"} readOnly className={inputCls} />;

  const saveBtn = (label: string) => (
    <Button type="submit" disabled={save.isPending} className="h-10 gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
      {save.isPending ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</> : <><Save className="h-3.5 w-3.5" />{label}</>}
    </Button>
  );

  /* ---------------- onboarding: no business registered yet ---------------- */
  if (!biz) {
    return <BusinessOnboardingWizard />;
  }

  const initials = biz.businessName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "PR";
  const toggleOrders = () => save.mutate({ isAcceptingOrders: !biz.isAcceptingOrders }, {});

  return (
    <div className="w-full space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Business Profile</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">Manage your business identity, service areas and verification documents.</p>
        </div>
        <Button size="sm" onClick={() => submit()} disabled={save.isPending} className="h-10 gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
          {save.isPending ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving…</> : <><Save className="h-3.5 w-3.5" />Save Changes</>}
        </Button>
      </div>

      <StatusBanner b={biz} onGoToDocuments={() => setTab("documents")} />

      {/* Hero */}
      <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
        <div className="relative h-48 w-full border-b border-border/60 bg-muted/40 sm:h-60">
          {biz.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={biz.coverUrl} alt="Cover" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <span className="text-xs font-medium text-muted-foreground">No cover photo</span>
            </div>
          )}
          {biz.coverUrl && <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />}
          <div className="absolute right-4 top-4 z-10 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={toggleOrders} disabled={save.isPending}
              className={cn("flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60", biz.isAcceptingOrders ? "bg-emerald-600 text-white" : "border border-border bg-background/95 text-muted-foreground")}>
              <span className={cn("h-2 w-2 rounded-full", biz.isAcceptingOrders ? "bg-white" : "bg-muted-foreground")} />{biz.isAcceptingOrders ? "Accepting Orders" : "Orders Paused"}
            </button>
            <Button type="button" size="sm" variant="secondary" className="gap-1.5 rounded-lg text-xs" disabled={cover.isPending} onClick={() => coverRef.current?.click()}>
              {cover.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}{biz.coverUrl ? "Change cover" : "Add cover photo"}
            </Button>
          </div>
        </div>
        <div className="relative px-5 pb-6 pt-4 sm:px-6 sm:pb-6 sm:pt-4">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
              <div className="relative z-10 -mt-16 w-fit sm:-mt-18">
                <Avatar className="h-24 w-24 rounded-full border-4 border-card bg-background ring-1 ring-border/50 sm:h-28 sm:w-28">
                  {biz.logoUrl && <AvatarImage src={biz.logoUrl} alt={biz.businessName} className="rounded-full object-cover" />}
                  <AvatarFallback className="rounded-full bg-muted text-2xl font-bold text-foreground">{initials}</AvatarFallback>
                </Avatar>
                <button type="button" onClick={() => logoRef.current?.click()} disabled={logo.isPending} title="Change logo" aria-label="Change logo"
                  className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground transition-colors hover:bg-muted disabled:opacity-60">
                  {logo.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="space-y-1 pt-1 sm:pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{biz.businessName}</h2>
                  {biz.category && <span className="rounded-md bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground">{biz.category.name}</span>}
                  {biz.status === "VERIFIED" && <Badge variant="success" className="rounded-md"><CheckCircle2 className="h-3 w-3" />Verified</Badge>}
                </div>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                  {biz.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{biz.city}</span>}
                  {biz.experienceYears != null && <span className="flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400"><Award className="h-3 w-3" />{biz.experienceYears}+ yrs experience</span>}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-lg border border-border/80 bg-muted/35 p-2.5 sm:px-4">
              <div className="text-center"><span className="flex items-center justify-center gap-1 text-base font-extrabold text-foreground"><Users className="h-4 w-4 text-muted-foreground" />{biz.staffCount}</span><span className="block text-xs text-muted-foreground">Team members</span></div>
              <div className="h-7 w-px bg-border/80" />
              <div className="text-center"><span className="block text-base font-extrabold text-foreground">{biz.documents.length}</span><span className="block text-xs text-muted-foreground">Documents</span></div>
            </div>
          </div>
        </div>
      </div>

      {overview}

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav aria-label="Profile sections" className="rounded-xl border border-border/80 bg-card p-4 lg:sticky lg:top-24">
          <p className="px-3 pb-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Profile settings</p>
          <div className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-2 lg:overflow-visible">
            {tabs.map((t) => {
              const Icon = t.icon; const active = tab === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)}
                  className={cn("flex shrink-0 items-center gap-3.5 rounded-lg px-3.5 py-3.5 text-left transition-colors lg:w-full", active ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", active ? "bg-white/15 dark:bg-slate-900/15" : "bg-muted")}><Icon className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-sm font-semibold lg:whitespace-normal">{t.label}</span>
                    <span className={cn("mt-0.5 hidden text-xs lg:block", active ? "text-white/75 dark:text-slate-900/70" : "text-muted-foreground")}>{t.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {tab === "business" && (
            <form onSubmit={submit} className="space-y-6 rounded-xl border border-border/80 bg-card p-6">
              <div className="space-y-1 border-b border-border/60 pb-4">
                <h3 className="text-base font-bold text-foreground">Business Identity &amp; Overview</h3>
                <p className="text-xs text-muted-foreground">This information is displayed publicly on your service listings and provider card.</p>
              </div>
              <div className="grid grid-cols-1 gap-5 text-sm md:grid-cols-2">
                <div className="space-y-1.5 md:col-span-2"><label htmlFor="biz-name" className={labelCls}><Building2 className="h-3.5 w-3.5" />Business / Company Name</label>
                  <Input id="biz-name" value={form.businessName} onChange={(e) => set("businessName", e.target.value)} className={inputCls} maxLength={100} /></div>
                <div className="space-y-1.5"><label className={labelCls}><Briefcase className="h-3.5 w-3.5" />Primary Service Category</label>{categorySelect}</div>
                <div className="space-y-1.5"><label htmlFor="biz-exp" className={labelCls}><Award className="h-3.5 w-3.5" />Experience (years in business)</label>
                  <Input id="biz-exp" type="number" min={0} max={100} value={form.experienceYears} onChange={(e) => set("experienceYears", e.target.value)} className={inputCls} /></div>
                <div className="space-y-1.5"><label htmlFor="biz-emp" className={labelCls}><Users className="h-3.5 w-3.5" />Number of employees</label>
                  <Input id="biz-emp" type="number" min={0} value={form.employees} onChange={(e) => set("employees", e.target.value)} className={inputCls} /></div>
                <div className="space-y-1.5">
                  <label className={labelCls}><Camera className="h-3.5 w-3.5" />Logo &amp; cover photo</label>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" className="h-10 gap-2 rounded-lg text-xs font-semibold" disabled={logo.isPending} onClick={() => logoRef.current?.click()}>{logo.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}{biz.logoUrl ? "Change logo" : "Upload logo"}</Button>
                    <Button type="button" variant="outline" className="h-10 gap-2 rounded-lg text-xs font-semibold" disabled={cover.isPending} onClick={() => coverRef.current?.click()}>{cover.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}{biz.coverUrl ? "Change cover" : "Upload cover"}</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB. Photos upload right away.</p>
                </div>
              </div>
              <div className="space-y-1.5 text-sm">
                <label className={labelCls}><MessageSquare className="h-3.5 w-3.5" />About your business</label>
                <RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Describe your expertise, certifications, guarantees and commitment to quality…" />
              </div>
              <div className="flex justify-end border-t border-border/60 pt-4">{saveBtn("Save Business Details")}</div>
            </form>
          )}

          {tab === "contact" && (
            <form onSubmit={submit} className="space-y-6 rounded-xl border border-border/80 bg-card p-6">
              <div className="space-y-1 border-b border-border/60 pb-4">
                <h3 className="text-base font-bold text-foreground">Contact, Location &amp; Service Areas</h3>
                <p className="text-xs text-muted-foreground">Your phone number, address and the neighbourhoods where you work.</p>
              </div>
              <div className="grid grid-cols-1 gap-5 text-sm md:grid-cols-2">
                <div className="space-y-1.5"><label className={labelCls}><Phone className="h-3.5 w-3.5" />Business phone</label>
                  <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+880 1812-345678" className={inputCls} maxLength={30} /></div>
                <div className="space-y-1.5"><label className={labelCls}><MapPin className="h-3.5 w-3.5" />City</label>
                  <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="e.g. Dhaka" className={inputCls} /></div>
                <div className="space-y-1.5 md:col-span-2"><label className={labelCls}><MapPin className="h-3.5 w-3.5" />Workshop / office address</label>
                  <Input value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="House #, Road #, Area, City" className={inputCls} maxLength={250} /></div>
              </div>
              <div className="space-y-3 border-t border-border/60 pt-4 text-xs">
                <div><h4 className="font-bold text-foreground">Service Coverage Areas ({form.serviceAreas.length})</h4><p className="text-xs text-muted-foreground">Areas where you provide on-site services. Customers search by area, so add every one you cover.</p></div>
                <div className="flex max-w-md gap-2">
                  <Input value={areaInput} onChange={(e) => setAreaInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addArea(); } }} placeholder="Type an area (e.g. Mirpur DOHS) and press Add" className="h-10 rounded-lg text-sm" />
                  <Button type="button" size="sm" onClick={addArea} className="h-10 shrink-0 gap-1 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"><Plus className="h-3.5 w-3.5" />Add</Button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {form.serviceAreas.map((area) => (
                    <span key={area} className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/40 px-3 py-1 text-xs font-semibold text-foreground">
                      {area}
                      <button type="button" onClick={() => set("serviceAreas", form.serviceAreas.filter((a) => a !== area))} className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive" title={`Remove ${area}`} aria-label={`Remove ${area}`}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                  {form.serviceAreas.length === 0 && <p className="text-sm text-muted-foreground">No areas yet — customers will not find you in area searches.</p>}
                </div>
              </div>
              <div className="flex justify-end border-t border-border/60 pt-4">{saveBtn("Save Locations")}</div>
            </form>
          )}

          {tab === "documents" && (<><DocumentsCard b={biz} /><HistoryCard b={biz} /></>)}
          {tab === "security" && USE_BACKEND_ACCOUNT && <PasswordCard />}
        </div>
      </div>

      <input ref={logoRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickImage("logo")} />
      <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickImage("cover")} />
    </div>
  );
}
