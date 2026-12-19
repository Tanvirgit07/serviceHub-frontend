"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft, ArrowRight, Award, Briefcase, Building2, Check, CheckCircle2, FileText, IdCard,
  Loader2, MapPin, Phone, Plus, ShieldCheck, Upload, UserCheck, Users, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { USE_BACKEND_CATEGORIES } from "@/lib/flags";
import { useProviderCategories } from "@/features/categories/hooks";
import { checkUpload, formatBytes } from "@/features/business/adapter";
import { businessApi, type BusinessType, type DocumentType } from "@/features/business/api";

const POPULAR_AREAS = ["Mirpur", "Dhanmondi", "Gulshan", "Uttara", "Banani", "Mohammadpur", "Badda", "Motijheel"];
const NO_CATEGORY = "none";

const STEPS = [
  { id: 1, title: "Business Type & Identity", hint: "Individual or Company" },
  { id: 2, title: "Location & Areas", hint: "Where you serve" },
  { id: 3, title: "Identity & Documents", hint: "Verify to go live" },
] as const;

export default function BusinessOnboardingWizard() {
  const qc = useQueryClient();
  const cats = useProviderCategories();
  const categories = (cats.data ?? []).filter((c) => c.status === "ACTIVE");

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1
  const [businessType, setBusinessType] = useState<BusinessType>("INDIVIDUAL");
  const [businessName, setBusinessName] = useState("");
  const [categoryId, setCategoryId] = useState(NO_CATEGORY);
  const [experienceYears, setExperienceYears] = useState("");
  const [employees, setEmployees] = useState("");
  const [description, setDescription] = useState("");

  // Step 2
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Dhaka");
  const [address, setAddress] = useState("");
  const [areaInput, setAreaInput] = useState("");
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);

  // Step 3
  const [nidNumber, setNidNumber] = useState("");
  const [tradeLicenseNumber, setTradeLicenseNumber] = useState("");
  const [docs, setDocs] = useState<Partial<Record<DocumentType, File>>>({});

  const addArea = (raw?: string) => {
    const val = (raw ?? areaInput).trim();
    if (!val) return;
    if (serviceAreas.some((a) => a.toLowerCase() === val.toLowerCase())) {
      if (!raw) setAreaInput("");
      return;
    }
    if (serviceAreas.length >= 40) return void toast.error("You can add up to 40 service areas");
    setServiceAreas((p) => [...p, val]);
    if (!raw) setAreaInput("");
  };

  const pickDoc = (type: DocumentType, file: File | undefined) => {
    if (!file) return;
    const problem = checkUpload(file, "document");
    if (problem) return void toast.error(problem);
    setDocs((p) => ({ ...p, [type]: file }));
  };

  const nextStep = () => {
    if (step === 1) {
      if (businessName.trim().length < 2) return void toast.error("Please enter your business or display name (2+ characters).");
      setStep(2);
    } else if (step === 2) {
      if (phone.trim().length < 6) return void toast.error("Please enter a valid contact phone number.");
      if (address.trim().length < 3) return void toast.error("Please enter your workshop or home address.");
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nidNumber.trim().length < 5) return void toast.error("Please enter your NID / National ID number.");
    if (businessType === "COMPANY" && tradeLicenseNumber.trim().length < 3) {
      return void toast.error("Please enter your Trade License number for company verification.");
    }

    setSubmitting(true);
    try {
      await businessApi.save({
        businessType,
        businessName: businessName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        ...(city.trim() ? { city: city.trim() } : {}),
        categoryId: categoryId === NO_CATEGORY ? null : categoryId,
        ...(experienceYears.trim() ? { experienceYears: Number(experienceYears) } : {}),
        ...(businessType === "COMPANY" && employees.trim() ? { employees: Number(employees) } : {}),
        description: description.trim() ? `<p>${description.trim()}</p>` : null,
        serviceAreas,
        nidNumber: nidNumber.trim(),
        ...(tradeLicenseNumber.trim() ? { tradeLicenseNumber: tradeLicenseNumber.trim() } : {}),
      });

      const entries = Object.entries(docs) as [DocumentType, File | undefined][];
      for (const [type, file] of entries) {
        if (!file) continue;
        await businessApi.uploadDocument({ type, file });
      }

      await qc.invalidateQueries({ queryKey: ["provider", "business"] });
      toast.success("Business registered and submitted for verification!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const docSlots: { type: DocumentType; title: string; hint: string; required?: boolean }[] = [
    {
      type: "NID",
      title: "National ID (NID) Copy",
      hint: "Clear photo or PDF of your NID (front & back). Required for all providers.",
      required: true,
    },
    ...(businessType === "COMPANY"
      ? [{
          type: "TRADE_LICENSE" as DocumentType,
          title: "Trade License",
          hint: "Updated municipal/city corporation trade license (PDF or photo).",
          required: true,
        }]
      : []),
    {
      type: "TIN",
      title: "TIN / Tax Certificate (Optional)",
      hint: "Optional for faster verification and invoicing.",
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="rounded-xl bg-slate-900 p-6 text-primary-foreground sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
          <ShieldCheck className="h-3.5 w-3.5" />Provider Verification
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">Register your business</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-primary-foreground/85">
          Complete these 3 quick steps so our team can verify your identity and unlock service publishing.
        </p>

        {/* Stepper */}
        <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => { if (s.id < step) setStep(s.id); }}
                disabled={s.id > step}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                  active
                    ? "border-white bg-white text-foreground"
                    : done
                      ? "border-white/30 bg-white/15 text-white hover:bg-white/20"
                      : "border-white/15 bg-white/5 text-white/65",
                )}
              >
                <span className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  active ? "bg-primary text-primary-foreground" : done ? "bg-emerald-500 text-white" : "bg-white/15",
                )}>
                  {done ? <Check className="h-4 w-4" /> : s.id}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{s.title}</p>
                  <p className={cn("truncate text-[11px]", active ? "text-muted-foreground" : "text-current opacity-80")}>{s.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-border/70 bg-card p-6 sm:p-8">
        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">1. Business Type &amp; Identity</h2>
              <p className="text-sm text-muted-foreground">Choose how you operate so we only ask for the documents you actually need.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  type: "INDIVIDUAL" as const,
                  icon: UserCheck,
                  title: "Individual / Solo Pro",
                  desc: "Freelance technician or solo specialist. Verify with NID only — no Trade License needed.",
                },
                {
                  type: "COMPANY" as const,
                  icon: Building2,
                  title: "Registered Company / Agency",
                  desc: "Team or registered business. Verify with Owner NID + Trade License.",
                },
              ].map((opt) => {
                const selected = businessType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setBusinessType(opt.type)}
                    className={cn(
                      "flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all",
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "border-border bg-background hover:border-slate-400 dark:hover:border-slate-600",
                    )}
                  >
                    <span className={cn(
                      "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                      selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    )}>
                      <opt.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-foreground">{opt.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="wiz-name" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  {businessType === "INDIVIDUAL" ? "Display / Service Name *" : "Registered Company Name *"}
                </label>
                <Input
                  id="wiz-name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={businessType === "INDIVIDUAL" ? "e.g. Rahim AC & Electrical" : "e.g. Dhaka Home Care Ltd."}
                  className="h-10 rounded-lg text-sm"
                  maxLength={100}
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Briefcase className="h-3.5 w-3.5 text-primary" />Primary Category
                </label>
                {USE_BACKEND_CATEGORIES ? (
                  <Select value={categoryId} onValueChange={setCategoryId} disabled={cats.isLoading}>
                    <SelectTrigger className="h-10 rounded-lg px-4 text-sm">
                      <SelectValue placeholder={cats.isLoading ? "Loading…" : "Choose a category"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_CATEGORY}>Choose later</SelectItem>
                      {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input value="Available in backend mode" readOnly className="h-10 rounded-lg text-sm" />
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="wiz-exp" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Award className="h-3.5 w-3.5 text-primary" />Experience (years)
                </label>
                <Input
                  id="wiz-exp"
                  type="number"
                  min={0}
                  max={80}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  placeholder="e.g. 4"
                  className="h-10 rounded-lg text-sm"
                />
              </div>

              {businessType === "COMPANY" && (
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="wiz-emp" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <Users className="h-3.5 w-3.5 text-primary" />Team Size (number of technicians/staff)
                  </label>
                  <Input
                    id="wiz-emp"
                    type="number"
                    min={1}
                    max={100000}
                    value={employees}
                    onChange={(e) => setEmployees(e.target.value)}
                    placeholder="e.g. 10"
                    className="h-10 rounded-lg text-sm"
                  />
                </div>
              )}

              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="wiz-bio" className="text-sm font-semibold text-foreground">
                  Short Bio / About Your Work <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <Textarea
                  id="wiz-bio"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe your skills, certifications, and service quality..."
                  className="min-h-[90px] rounded-xl text-sm"
                  maxLength={2000}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">2. Contact, Location &amp; Service Areas</h2>
              <p className="text-sm text-muted-foreground">Help customers and our verification team reach you and know where you operate.</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="wiz-phone" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Phone className="h-3.5 w-3.5 text-primary" />Business Phone *
                </label>
                <Input
                  id="wiz-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1XXX-XXXXXX"
                  className="h-10 rounded-lg text-sm"
                  maxLength={30}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="wiz-city" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" />City
                </label>
                <Input
                  id="wiz-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Dhaka"
                  className="h-10 rounded-lg text-sm"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="wiz-addr" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" />Workshop / Office Address *
                </label>
                <Input
                  id="wiz-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House #, Road #, Area, City"
                  className="h-10 rounded-lg text-sm"
                  maxLength={250}
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-border/60 pt-5">
              <div>
                <h3 className="text-sm font-bold text-foreground">Service Coverage Areas ({serviceAreas.length})</h3>
                <p className="text-xs text-muted-foreground">Pick areas or type your own so customers near you can find your services.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_AREAS.map((area) => {
                  const active = serviceAreas.some((a) => a.toLowerCase() === area.toLowerCase());
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => active ? setServiceAreas((p) => p.filter((a) => a.toLowerCase() !== area.toLowerCase())) : addArea(area)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        active ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-muted/30 text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground",
                      )}
                    >
                      {active ? "✓ " : "+ "}{area}
                    </button>
                  );
                })}
              </div>
              <div className="flex max-w-md gap-2">
                <Input
                  value={areaInput}
                  onChange={(e) => setAreaInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addArea(); } }}
                  placeholder="Add custom area (e.g. Bashundhara R/A)"
                  className="h-10 rounded-lg text-sm"
                />
                <Button type="button" variant="outline" onClick={() => addArea()} className="h-11 shrink-0 gap-1 rounded-xl px-4">
                  <Plus className="h-4 w-4" />Add
                </Button>
              </div>
              {serviceAreas.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {serviceAreas.map((area) => (
                    <span key={area} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {area}
                      <button type="button" onClick={() => setServiceAreas((p) => p.filter((a) => a !== area))} aria-label={`Remove ${area}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">3. Identity &amp; Verification Documents</h2>
              <p className="text-sm text-muted-foreground">
                Provide your ID number and clear document copies. Our team usually verifies within 1–2 business days.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className={cn("space-y-2", businessType === "INDIVIDUAL" && "sm:col-span-2")}>
                <label htmlFor="wiz-nid" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <IdCard className="h-4 w-4 text-primary" />NID / National ID Number *
                </label>
                <Input
                  id="wiz-nid"
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value)}
                  placeholder="e.g. 1995XXXXXXXXX"
                  className="h-10 rounded-lg text-sm"
                  maxLength={40}
                />
              </div>

              {businessType === "COMPANY" && (
                <div className="space-y-2">
                  <label htmlFor="wiz-tl" className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <FileText className="h-4 w-4 text-primary" />Trade License Number *
                  </label>
                  <Input
                    id="wiz-tl"
                    value={tradeLicenseNumber}
                    onChange={(e) => setTradeLicenseNumber(e.target.value)}
                    placeholder="e.g. TRAD/DSCC/012345"
                    className="h-10 rounded-lg text-sm"
                    maxLength={60}
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-border/60 pt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Document Uploads (JPG, PNG, WebP or PDF · max 8 MB)
              </p>
              <div className="grid gap-3">
                {docSlots.map((slot) => {
                  const file = docs[slot.type];
                  return (
                    <div key={slot.type} className="flex flex-col justify-between gap-3 rounded-xl border border-border/70 bg-muted/20 p-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-foreground">{slot.title}</p>
                          {slot.required && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">Recommended</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{slot.hint}</p>
                        {file && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {file.name} ({formatBytes(file.size)})
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-xs font-semibold hover:bg-muted">
                          <Upload className="h-3.5 w-3.5" />
                          {file ? "Replace" : "Choose file"}
                          <input
                            type="file"
                            accept="application/pdf,image/jpeg,image/png,image/webp"
                            hidden
                            onChange={(e) => { pickDoc(slot.type, e.target.files?.[0]); e.target.value = ""; }}
                          />
                        </label>
                        {file && (
                          <Button type="button" variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-destructive" onClick={() => setDocs((p) => { const n = { ...p }; delete n[slot.type]; return n; })} aria-label="Remove file">
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex items-center justify-between border-t border-border/60 pt-5">
          {step > 1 ? (
            <Button type="button" variant="outline" className="h-11 gap-1.5 rounded-xl px-5" disabled={submitting} onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
              <ArrowLeft className="h-4 w-4" />Back
            </Button>
          ) : <div />}

          {step < 3 ? (
            <Button type="button" className="h-11 gap-1.5 rounded-xl px-6 font-semibold" onClick={nextStep}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="submit" disabled={submitting} className="h-11 gap-2 rounded-xl px-6 font-semibold">
              {submitting ? <><Loader2 className="h-4 w-4 animate-spin" />Submitting…</> : <><ShieldCheck className="h-4 w-4" />Submit for Verification</>}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
