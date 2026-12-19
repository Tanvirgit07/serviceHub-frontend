"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle, ArrowLeft, Check, Circle, Clock, DollarSign, FileText, ImageIcon, LayoutList, ListChecks, Loader2, Save, Send, ShieldCheck, X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichTextEditor from "@/components/shared/RichTextEditor";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { useProviderCategories } from "@/features/categories/hooks";
import { providerServicesApi, type HighlightType, type OwnerService, type ServiceInput, type ServiceUpdate } from "@/features/services/api/provider.api";
import { useServiceWrites } from "@/features/services/hook/useProviderServices";
import { ListInput, Section } from "../CreateService";
import PhotoManager, { MAX_PHOTOS, type PhotoItem } from "./PhotoManager";
import { ServiceNotice, StatusBadge, VerifyBanner, isReturnedDraft, money, useVerification } from "./shared";

const labelCls = "text-sm font-semibold text-foreground";
const inputCls = "h-10 rounded-lg text-sm";
const NONE = "none";
const DURATION_PRESETS = [30, 60, 90, 120, 180, 240];

interface FormState {
  title: string; categoryId: string; subCategoryId: string; price: string; staffCommissionPercent: string; duration: string; availability: boolean; description: string;
  features: string[]; inclusions: string[]; exclusions: string[]; photos: PhotoItem[];
}

const fromService = (s?: OwnerService): FormState => ({
  title: s?.title ?? "", categoryId: s?.categoryId ?? "", subCategoryId: s?.subCategoryId ?? NONE, price: s ? String(s.price) : "",
  staffCommissionPercent: s?.staffCommissionPercent !== undefined ? String(s.staffCommissionPercent) : "40",
  duration: s?.duration ? String(s.duration) : "", availability: s?.availability ?? true, description: s?.description ?? "",
  features: s?.highlights.filter((h) => h.type === "FEATURE").map((h) => h.text) ?? [],
  inclusions: s?.highlights.filter((h) => h.type === "INCLUDED").map((h) => h.text) ?? [],
  exclusions: s?.highlights.filter((h) => h.type === "EXCLUDED").map((h) => h.text) ?? [],
  photos: [...(s?.images ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => ({ key: i.id, serverId: i.id, url: i.url })),
});

const highlightsOf = (f: FormState): { type: HighlightType; text: string }[] => [
  ...f.features.map((text) => ({ type: "FEATURE" as const, text })),
  ...f.inclusions.map((text) => ({ type: "INCLUDED" as const, text })),
  ...f.exclusions.map((text) => ({ type: "EXCLUDED" as const, text })),
];

/** Friendly description of the first problem, or null when the form can be saved. */
function validate(f: FormState): string | null {
  const title = f.title.trim();
  if (title.length < 3 || title.length > 120) return "Please enter a service title (3 to 120 characters).";
  if (!f.categoryId) return "Please choose a category for your service.";
  if (f.subCategoryId === NONE) return "Please choose a sub-category for your service.";
  const price = Number(f.price);
  if (!f.price.trim() || !(price > 0) || price > 10_000_000) return "Please enter a price greater than 0.";
  if (f.staffCommissionPercent.trim()) {
    const comm = Number(f.staffCommissionPercent);
    if (!Number.isFinite(comm) || comm < 0 || comm > 100) return "Staff commission pool must be between 0% and 100%.";
  }
  if (f.duration.trim()) {
    const d = Number(f.duration);
    if (!Number.isInteger(d) || d < 5 || d > 1440) return "Duration must be a whole number of minutes between 5 and 1440 (24 hours).";
  }
  if (stripHtml(f.description).length < 10) return "Please describe your service in a little more detail (at least 10 characters).";
  const hl = highlightsOf(f);
  if (hl.length > 20) return "You can add up to 20 items in total across Included, Not included and Key features.";
  if (hl.some((h) => h.text.length > 200)) return "Each Included / Not included / Key feature item must be 200 characters or fewer.";
  if (f.photos.length > MAX_PHOTOS) return `You can add up to ${MAX_PHOTOS} photos.`;
  return null;
}

type SaveMode = "draft" | "submit";

export default function ServiceFormLive({ service }: { service?: OwnerService }) {
  const router = useRouter();
  const editing = Boolean(service);
  const [base, setBase] = useState<OwnerService | undefined>(service);
  const [form, setForm] = useState<FormState>(() => fromService(service));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<SaveMode | null>(null);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (problem) setProblem(null);
  };

  // Free the temporary preview URLs of photos that were chosen but never uploaded.
  const photosRef = useRef(form.photos);
  useEffect(() => { photosRef.current = form.photos; }, [form.photos]);
  useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), []);

  const categories = useProviderCategories();
  const verification = useVerification();
  const writes = useServiceWrites();

  const suspended = base?.status === "SUSPENDED";
  const options = useMemo(() => {
    const live = (categories.data ?? []).filter((c) => c.enabled && c.status === "ACTIVE").map((c) => ({ id: c.id, name: c.name }));
    if (base?.category && !live.some((c) => c.id === base.category!.id)) live.push({ id: base.category.id, name: base.category.name });
    return live;
  }, [categories.data, base]);
  const subOptions = useMemo(() => {
    const c = (categories.data ?? []).find((x) => x.id === form.categoryId);
    const list = c ? [...c.subCategories] : [];
    if (base?.subCategory && base.categoryId === form.categoryId && !list.some((s) => s.id === base.subCategory!.id)) list.push(base.subCategory);
    return list;
  }, [categories.data, form.categoryId, base]);

  const checklist = [
    { label: "Service title", ok: form.title.trim().length >= 3 },
    { label: "Category", ok: Boolean(form.categoryId) },
    { label: "Sub-category", ok: form.subCategoryId !== NONE },
    { label: "Price", ok: Number(form.price) > 0 },
    { label: "Description", ok: !isRichTextEmpty(form.description) },
    { label: "Duration (recommended)", ok: Number(form.duration) >= 5 },
    { label: "At least one photo (recommended)", ok: form.photos.length > 0 },
  ];
  const pct = Math.round((checklist.filter((c) => c.ok).length / checklist.length) * 100);

  /** What changed compared with the saved service (create: everything). */
  const diff = (): ServiceUpdate => {
    const hl = highlightsOf(form);
    const d: ServiceUpdate = {};
    if (!base) return d;
    if (form.title.trim() !== base.title) d.title = form.title.trim();
    if (form.description !== base.description) d.description = form.description;
    if (Number(form.price) !== base.price) d.price = Number(form.price);
    if (form.categoryId !== base.categoryId) d.categoryId = form.categoryId;
    const sub = form.subCategoryId === NONE ? null : form.subCategoryId;
    if (form.categoryId !== base.categoryId || sub !== base.subCategoryId) {
      if (sub) d.subCategoryId = sub;
    }
    if (form.duration.trim() && Number(form.duration) !== base.duration) d.duration = Number(form.duration);
    if (form.staffCommissionPercent.trim() && Number(form.staffCommissionPercent) !== (base.staffCommissionPercent ?? 40)) {
      d.staffCommissionPercent = Math.min(100, Math.max(0, Number(form.staffCommissionPercent) || 0));
    }
    if (form.availability !== base.availability) d.availability = form.availability;
    if (JSON.stringify(hl) !== JSON.stringify(base.highlights.map((h) => ({ type: h.type, text: h.text })))) d.highlights = hl;
    return d;
  };
  const photosChanged = () => {
    if (!base) return form.photos.length > 0;
    const saved = [...base.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.id);
    return form.photos.length !== saved.length || form.photos.some((p, i) => p.serverId !== saved[i]);
  };
  const needsReviewWarning = () => {
    if (base?.status !== "PUBLISHED") return false;
    const d = diff();
    const addedOrRemoved = form.photos.some((p) => p.file) || base.images.some((i) => !form.photos.some((p) => p.serverId === i.id));
    return Boolean(d.title !== undefined || d.description !== undefined || d.price !== undefined || d.categoryId !== undefined || d.subCategoryId !== undefined || addedOrRemoved);
  };

  const done = () => router.push("/provider/p_services");
  const loadFresh = async (id: string) => {
    const fresh = await providerServicesApi.get(id).catch(() => null);
    if (fresh) { setBase(fresh); setForm(fromService(fresh)); }
  };

  const createFlow = async (mode: SaveMode) => {
    const input: ServiceInput = {
      title: form.title.trim(), description: form.description, price: Number(form.price), categoryId: form.categoryId,
      staffCommissionPercent: Math.min(100, Math.max(0, Number(form.staffCommissionPercent) || 40)),
      ...(form.subCategoryId !== NONE ? { subCategoryId: form.subCategoryId } : {}),
      ...(form.duration.trim() ? { duration: Number(form.duration) } : {}),
      availability: form.availability, highlights: highlightsOf(form), draft: mode === "draft",
    };
    const created = await writes.create.mutateAsync(input);
    const files = form.photos.flatMap((p) => (p.file ? [p.file] : []));
    if (files.length) {
      try {
        await writes.upload.mutateAsync({ id: created.id, files });
      } catch (e) {
        toast.warning(`Your service was saved, but the photos could not be uploaded: ${(e as Error).message} You can add photos from the edit page.`, { duration: 12000 });
        router.push(`/provider/p_services/edit/${created.id}`);
        return;
      }
    }
    if (mode === "submit" && created.status !== "PENDING_APPROVAL") toast.success("Saved as a draft. Verify your business to send it for review.");
    else toast.success(created.status === "PENDING_APPROVAL" ? "Sent for review. We will let you know once it is checked." : "Saved as a draft. You can finish it any time.");
    done();
  };

  const editFlow = async (mode: SaveMode) => {
    if (!base) return;
    const id = base.id;
    const patch = diff();
    const touchesPhotos = photosChanged();
    if (!Object.keys(patch).length && !touchesPhotos && !(mode === "submit" && base.status === "DRAFT")) { toast.info("There are no changes to save."); return; }

    let current = base;
    if (Object.keys(patch).length) current = await writes.update.mutateAsync({ id, data: patch });

    // Photos: the text above is already saved, so a photo problem never loses it.
    try {
      for (const img of base.images.filter((i) => !form.photos.some((p) => p.serverId === i.id))) {
        current = await writes.removeImage.mutateAsync({ id, imageId: img.id });
      }
      const files = form.photos.flatMap((p) => (p.file ? [p.file] : []));
      let added: string[] = [];
      if (files.length) {
        const before = new Set(current.images.map((i) => i.id));
        current = await writes.upload.mutateAsync({ id, files });
        added = current.images.filter((i) => !before.has(i.id)).sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.id);
      }
      let k = 0;
      const wanted = form.photos.map((p) => p.serverId ?? added[k++]).filter((x): x is string => Boolean(x));
      const have = [...current.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.id);
      if (wanted.length === have.length && wanted.some((x, i) => x !== have[i])) current = await writes.reorder.mutateAsync({ id, imageIds: wanted });
    } catch (e) {
      toast.warning(`Your changes were saved, but the photos could not be updated: ${(e as Error).message}`, { duration: 12000 });
      await loadFresh(id);
      return;
    }

    if (mode === "submit" && current.status === "DRAFT") {
      current = await writes.submit.mutateAsync(id);
      toast.success("Sent for review. We will let you know once it is checked.");
    } else if (current.status === "PENDING_APPROVAL" && base.status === "PUBLISHED") {
      toast.success("Saved. Because you changed key details, your service is under review again.");
    } else {
      toast.success("Changes saved");
    }
    done();
  };

  const run = async (mode: SaveMode) => {
    const msg = validate(form);
    setProblem(msg);
    if (msg) { toast.error(msg); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setBusy(true);
    try {
      if (editing) await editFlow(mode); else await createFlow(mode);
    } catch (e) {
      const m = (e as Error).message || "Something went wrong. Please try again.";
      setProblem(m);
      toast.error(m);
    } finally {
      setBusy(false);
    }
  };

  const request = (mode: SaveMode) => {
    if (editing && needsReviewWarning()) setConfirmMode(mode);
    else void run(mode);
  };

  const status = base?.status;
  const unverified = verification.state === "unverified";
  const returned = base ? isReturnedDraft(base) : false;
  const canSubmitFromHere = !editing || status === "DRAFT";

  const Buttons = ({ className }: { className?: string }) => {
    if (suspended) return <Button asChild variant="outline" className="h-10 rounded-lg"><Link href="/provider/p_services">Back to services</Link></Button>;
    const submitLabel = returned ? "Fix & resubmit" : "Submit for review";
    return (
      <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
        <Button type="button" variant="outline" disabled={busy} onClick={() => request("draft")} className="h-10 flex-1 gap-2 rounded-lg px-4 text-xs font-semibold">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{editing ? "Save changes" : "Save as draft"}
        </Button>
        {canSubmitFromHere && (
          <Button type="button" disabled={busy || unverified} onClick={() => request("submit")} title={unverified ? "Verify your business to send services for review" : undefined}
            className="h-10 flex-1 gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{submitLabel}
          </Button>
        )}
      </div>
    );
  };

  // Nothing to publish into yet: say so clearly instead of showing a form that cannot be completed.
  if (!editing && !categories.isLoading && !categories.isError && options.length === 0) {
    const platformHasCategories = (categories.data ?? []).some((c) => c.status === "ACTIVE");
    return (
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center p-6">
        <div className="w-full max-w-xl rounded-lg border border-border/70 bg-card p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-primary/10 text-primary"><ListChecks className="h-7 w-7" /></div>
          <h1 className="mt-5 text-xl font-extrabold tracking-tight text-foreground">
            {platformHasCategories ? "Turn on a category to add services" : "No service categories are available yet"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {platformHasCategories
              ? "Every service belongs to a category. Switch on the categories that match your business, and you can start listing right away."
              : "Services are listed under categories, and the ServiceHub team hasn't published any yet. You can ask for the category your business needs, and we'll add it as soon as we've reviewed your request."}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button asChild className="h-10 rounded-lg px-6"><Link href="/provider/p_categories">{platformHasCategories ? "Open Categories" : "Request a category"}</Link></Button>
            <Button asChild variant="outline" className="h-10 rounded-lg px-6"><Link href="/provider/p_services">Back to Services</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  const cover = form.photos[0]?.url;
  const catName = options.find((c) => c.id === form.categoryId)?.name;

  return (
    <div className="p-6">
      <div className="w-full space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 h-8 gap-1.5 text-xs text-muted-foreground">
              <Link href="/provider/p_services"><ArrowLeft className="h-3.5 w-3.5" />Back to Services</Link>
            </Button>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{editing ? "Edit Service" : "Create a New Service"}</h1>
              {status && <StatusBadge status={status} />}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {editing ? "Update your details, rates and photos." : "Add your details, rates and photos. Save a draft any time and finish later."}
            </p>
          </div>
          <div className="w-full rounded-lg border border-border/80 bg-card p-4 sm:w-72">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
              <span className="flex items-center gap-1.5"><ListChecks className="h-4 w-4 text-emerald-600" />Listing progress</span>
              <span className="font-bold tabular-nums text-emerald-600">{pct}%</span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} /></div>
          </div>
        </div>

        {base && <ServiceNotice service={base} />}
        {unverified && !suspended && <VerifyBanner status={verification.status} />}
        {status === "PUBLISHED" && (
          <p className="rounded-lg border border-border/70 bg-muted/30 p-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">Good to know:</span> changing the title, description, price, category or photos of a live service sends it back for a quick review. Other changes, like availability, duration and the lists, apply right away.
          </p>
        )}
        {problem && (
          <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{problem}</span>
          </div>
        )}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <form id="service-form" onSubmit={(e) => { e.preventDefault(); if (!busy && !suspended) request("draft"); }} className="min-w-0">
            <fieldset disabled={suspended || busy} className="min-w-0 space-y-6">
              <Section n={1} icon={LayoutList} title="Basic information" description="What you offer and where it belongs.">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <label htmlFor="svc-title" className={labelCls}>Service title *</label>
                    <Input id="svc-title" placeholder="e.g. AC Master Servicing & Gas Refill" value={form.title} maxLength={120} onChange={(e) => set("title", e.target.value)} className={inputCls} />
                  </div>
                  <div className="space-y-2">
                    <label className={labelCls}>Category *</label>
                    <Select value={form.categoryId || undefined} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v, subCategoryId: NONE }))}>
                      <SelectTrigger aria-label="Category" className={cn(inputCls, "px-4")}><SelectValue placeholder={categories.isLoading ? "Loading categories..." : "Choose a category"} /></SelectTrigger>
                      <SelectContent>{options.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                    {categories.isError ? (
                      <p className="text-xs text-destructive">Could not load your categories. <button type="button" onClick={() => categories.refetch()} className="font-semibold underline">Try again</button></p>
                    ) : !categories.isLoading && (
                      <p className="text-xs text-muted-foreground">
                        {options.length === 0
                          ? <>You have no categories switched on. <Link href="/provider/p_categories" className="font-semibold text-primary hover:underline">Open Categories</Link> to turn one on.</>
                          : <>Missing a category? <Link href="/provider/p_categories" className="font-semibold text-primary hover:underline">Manage or request one</Link>.</>}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className={labelCls}>Service Type *</label>
                    <Select value={form.subCategoryId === NONE ? undefined : form.subCategoryId} onValueChange={(v) => set("subCategoryId", v)} disabled={!form.categoryId || subOptions.length === 0}>
                      <SelectTrigger aria-label="Service Type" className={cn(inputCls, "px-4")}><SelectValue placeholder={form.categoryId ? "Choose a service type" : "Choose a category first"} /></SelectTrigger>
                      <SelectContent>
                        {subOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {form.categoryId && subOptions.length === 0 && <p className="text-xs text-amber-600">This category has no service types yet, so services cannot be added to it. Please ask the admin to add one.</p>}
                  </div>
                </div>
              </Section>

              <Section n={2} icon={DollarSign} title="Pricing & duration" description="Set a clear rate so customers know what to expect.">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="svc-price" className={labelCls}>Base Price *</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">$</span>
                      <Input id="svc-price" type="number" min="0.01" step="0.01" placeholder="45" value={form.price} onChange={(e) => set("price", e.target.value)} className={cn(inputCls, "pl-8")} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="svc-duration" className={labelCls}>Estimated duration (minutes)</label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="svc-duration" type="number" min="5" max="1440" step="5" placeholder="60 (or leave blank)" value={form.duration} onChange={(e) => set("duration", e.target.value)} className={cn(inputCls, "pl-10")} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DURATION_PRESETS.map((m) => (
                        <button key={m} type="button" onClick={() => set("duration", String(m))}
                          className={cn("rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors", form.duration === String(m) ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600")}>
                          {m >= 60 ? `${m / 60} hr` : `${m} min`}
                        </button>
                      ))}
                      {form.duration && (
                        <button type="button" onClick={() => set("duration", "")}
                          className="rounded-lg border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                          Flexible
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label htmlFor="svc-staff-pool" className={labelCls}>Staff Commission Pool (%) — split equally among assigned staff</label>
                    <Input id="svc-staff-pool" type="number" min="0" max="100" step="1" placeholder="40" value={form.staffCommissionPercent} onChange={(e) => set("staffCommissionPercent", e.target.value)} className={inputCls} />
                    <p className="text-xs text-muted-foreground">
                      When an order is completed, this % of the order total is divided equally among the staff assigned to the job (e.g. 40% ÷ 2 staff = 20% each).
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-lg border border-border/80 bg-muted/30 p-4 sm:col-span-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Open for bookings</p>
                      <p className="text-xs text-muted-foreground">Turn this off to pause new bookings without removing the service.</p>
                    </div>
                    <Switch checked={form.availability} onCheckedChange={(v) => set("availability", v)} aria-label="Open for bookings" />
                  </div>
                </div>
              </Section>

              <Section n={3} icon={ImageIcon} title="Photos" description="Good, bright photos get more bookings. Add up to 8.">
                <PhotoManager items={form.photos} onChange={(p) => set("photos", p)} disabled={suspended || busy} />
                {!editing && <p className="text-xs text-muted-foreground">Photos are uploaded right after your service is saved.</p>}
              </Section>

              <Section n={4} icon={FileText} title="Detailed description" description="Explain the steps you perform and the value for the customer.">
                <div className="space-y-2">
                  <label className={labelCls}>Description *</label>
                  <RichTextEditor value={form.description} onChange={(v) => set("description", v)} placeholder="Describe what this service includes, the steps you follow, and why customers should choose you..." />
                  <p className="text-xs text-muted-foreground">Use headings, bold text and lists to make it easy to scan.</p>
                </div>
              </Section>

              <Section n={5} icon={ListChecks} title="What's covered" description="Add items one by one. They appear as tags on your listing.">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                  <ListInput id="svc-inc" label="Included" placeholder="e.g. Jet chemical cleaning" items={form.inclusions} onChange={(v) => set("inclusions", v)} tone="success" icon={Check} />
                  <ListInput id="svc-exc" label="Not included" placeholder="e.g. Spare parts cost" items={form.exclusions} onChange={(v) => set("exclusions", v)} tone="muted" icon={X} />
                </div>
                <ListInput id="svc-feat" label="Key features & guarantees" placeholder="e.g. 30-day warranty" items={form.features} onChange={(v) => set("features", v)} tone="primary" icon={ShieldCheck} />
              </Section>

              <div className="xl:hidden"><Buttons /></div>
            </fieldset>
          </form>

          <aside className="space-y-5 xl:sticky xl:top-24">
            <div className="overflow-hidden rounded-lg border border-border/70 bg-card">
              <div className="border-b border-border/60 bg-muted/30 px-5 py-3.5 text-sm font-semibold text-foreground">How customers will see it</div>
              <div className="p-4">
                <div className="overflow-hidden rounded-lg border border-border/70 bg-background">
                  <div className="relative aspect-[16/10] bg-muted">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" className="h-full w-full object-cover" />
                    ) : <div className="flex h-full w-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /></div>}
                    {catName && <span className="absolute left-3 top-3 rounded-md bg-background/95 px-2.5 py-1 text-[11px] font-bold text-foreground">{catName}</span>}
                  </div>
                  <div className="space-y-2.5 p-4">
                    <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground">{form.title.trim() || "Your service title"}</h3>
                    {Number(form.duration) > 0 && <p className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" />{form.duration} min</p>}
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{stripHtml(form.description) || "Your description will appear here..."}</p>
                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <div><p className="text-[11px] text-muted-foreground">Starting at</p><p className="text-xl font-extrabold tracking-tight text-foreground">{Number(form.price) > 0 ? money(Number(form.price)) : "$0"}</p></div>
                      <span className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">Book now</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border/70 bg-card p-5">
              <p className="text-sm font-bold text-foreground">Checklist</p>
              <ul className="mt-3 space-y-2.5">
                {checklist.map((c) => (
                  <li key={c.label} className={cn("flex items-center gap-2.5 text-sm", c.ok ? "text-foreground" : "text-muted-foreground")}>
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-emerald-500 text-white" : "border border-border")}>{c.ok ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2" />}</span>
                    {c.label}
                  </li>
                ))}
              </ul>
              {!suspended && (
                <p className="mt-4 text-xs text-muted-foreground">
                  {editing ? (canSubmitFromHere ? "Save your changes, or send the service for review when it is ready." : "Your changes are saved when you press Save changes.")
                    : "Not ready yet? Save as a draft. A draft is private and you can finish it later."}
                </p>
              )}
              <div className="mt-5 hidden xl:block"><Buttons /></div>
            </div>
          </aside>
        </div>
      </div>

      <Dialog open={confirmMode !== null} onOpenChange={(o) => !o && setConfirmMode(null)}>
        <DialogContent className="rounded-lg sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Send this service back for review?</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              You changed key details (title, description, price, category or photos) of a live service. Our team will check it again, and until it is approved customers will not see it. Other changes apply right away.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" className="rounded-lg" onClick={() => setConfirmMode(null)}>Keep editing</Button>
            <Button className="rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900" onClick={() => { const m = confirmMode; setConfirmMode(null); if (m) void run(m); }}>Save and send for review</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
