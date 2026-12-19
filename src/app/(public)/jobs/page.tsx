"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Briefcase, Building2, CheckCircle2, ChevronRight, Loader2, MapPin, Search, Send, Star, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/customer/EmptyState";
import { PublicContainer } from "@/components/customer/PageHeader";
import { Field } from "@/components/provider/FormBits";
import { sanitizeHtml } from "@/lib/richText";
import { formatPayTerms, jobsApi, roleLabel, STAFF_ROLE_OPTIONS, type PublicJobPost } from "@/features/staff/api";

export default function PublicJobsPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [area, setArea] = useState("");
  const [applying, setApplying] = useState<PublicJobPost | null>(null);

  const [applicantName, setApplicantName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [experienceYears, setExperienceYears] = useState("1");
  const [nidNumber, setNidNumber] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [areasText, setAreasText] = useState("");
  const [coverNote, setCoverNote] = useState("");

  const jobsQ = useQuery({
    queryKey: ["public", "jobs", search, role, area],
    queryFn: () => jobsApi.listPublic({ search: search.trim() || undefined, role, area: area.trim() || undefined }),
    retry: 1,
  });

  const applyMut = useMutation({
    mutationFn: ({ jobId, data }: { jobId: string; data: Parameters<typeof jobsApi.apply>[1] }) =>
      jobsApi.apply(jobId, data),
    onSuccess: () => {
      toast.success("Application submitted! The agency will review your profile and contact you.");
      setApplying(null);
      setApplicantName("");
      setPhone("");
      setEmail("");
      setNidNumber("");
      setCoverNote("");
    },
    onError: (e: Error) => toast.error(e.message || "Could not submit application"),
  });

  const submitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applying) return;
    applyMut.mutate({
      jobId: applying.id,
      data: {
        applicantName: applicantName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        experienceYears: Math.max(0, Number(experienceYears) || 0),
        skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        workAreas: areasText.split(",").map((s) => s.trim()).filter(Boolean),
        ...(nidNumber.trim() ? { nidNumber: nidNumber.trim() } : {}),
        coverNote: coverNote.trim(),
      },
    });
  };

  const jobs = jobsQ.data ?? [];
  const hasFilters = Boolean(search.trim() || role !== "ALL" || area.trim());

  return (
    <div className="min-h-screen bg-muted/20">
      {/* ------------------------------ header + filters ------------------------------ */}
      <section className="border-b border-border/60 bg-background">
        <PublicContainer className="py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-foreground">Jobs</span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-3 py-1 text-xs font-semibold text-foreground">
                <Briefcase className="h-3.5 w-3.5 text-primary" />
                ServiceHub Careers &amp; Agency Hiring
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Find Technician &amp; Staff Jobs</h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Verified service agencies on ServiceHub are hiring skilled technicians, plumbers, electricians, cleaners, and support staff. Apply directly and get your Staff Portal invite once hired.
              </p>
            </div>

            {!jobsQ.isLoading && (
              <div className="flex shrink-0 items-center divide-x divide-border overflow-hidden rounded-xl border border-border/80 bg-muted/30">
                <div className="px-5 py-3 text-center sm:px-6">
                  <p className="text-2xl font-extrabold tabular-nums tracking-tight">{jobs.length}</p>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Open Roles</p>
                </div>
                <div className="px-5 py-3 text-center sm:px-6">
                  <p className="text-2xl font-extrabold tabular-nums tracking-tight">
                    {jobs.reduce((sum, j) => sum + (j.remainingOpenings || 0), 0)}
                  </p>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Vacancies</p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-col gap-1.5 rounded-xl border border-border/80 bg-muted/35 p-1.5 transition-colors focus-within:border-primary/50 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/15 sm:flex-row sm:items-center">
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by job title or agency name…"
                aria-label="Search jobs"
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="hidden h-7 w-px bg-border/80 sm:block" />

            <div className="sm:w-52">
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="h-11 w-full rounded-xl border-0 bg-transparent text-sm font-medium shadow-none focus:ring-0">
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Roles</SelectItem>
                  {STAFF_ROLE_OPTIONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="hidden h-7 w-px bg-border/80 sm:block" />

            <div className="relative flex items-center sm:w-56">
              <MapPin className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Area (e.g. Banani)"
                aria-label="Filter by area"
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {area && (
                <button
                  type="button"
                  onClick={() => setArea("")}
                  aria-label="Clear area"
                  className="absolute right-2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setRole("ALL");
                  setArea("");
                }}
                className="h-11 rounded-xl px-4 text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}
          </div>
        </PublicContainer>
      </section>

      {/* ------------------------------ job listings ------------------------------ */}
      <PublicContainer className="py-8 sm:py-10">
        {jobsQ.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-border/60 bg-muted" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No matching job circulars right now"
            description="Try clearing your filters or check back soon as verified agencies post new openings."
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setRole("ALL");
                    setArea("");
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {jobs.map((j) => (
              <article
                key={j.id}
                className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-6 transition-colors duration-200 hover:border-primary/40"
              >
                <div className="space-y-4">
                  {/* Top header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-muted/60 text-primary">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-extrabold tracking-tight text-foreground">
                          {j.title}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground/90">
                            {j.business?.businessName ?? "Verified Agency"}
                          </span>
                          {j.business && j.business.ratingCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-foreground">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {j.business.ratingAvg.toFixed(1)}
                            </span>
                          )}
                          {j.business?.city && <span>· {j.business.city}</span>}
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold">
                      {roleLabel(j.role)}
                    </Badge>
                  </div>

                  {/* Key facts */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {formatPayTerms(j.payType, j.payAmount)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      {j.remainingOpenings} opening{j.remainingOpenings === 1 ? "" : "s"} left
                    </span>
                    {j.workAreas.slice(0, 3).map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground"
                      >
                        <MapPin className="h-3 w-3 text-primary" />
                        {a}
                      </span>
                    ))}
                    {j.workAreas.length > 3 && (
                      <span className="text-xs font-medium text-muted-foreground">
                        +{j.workAreas.length - 3} more
                      </span>
                    )}
                  </div>

                  {/* Description (rich HTML) */}
                  <div
                    className="line-clamp-3 text-sm leading-relaxed text-muted-foreground [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-1.5 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-5"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(j.description) }}
                  />

                  {j.requirements && (
                    <div className="rounded-xl border border-border/60 bg-muted/35 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">Requirements: </span>
                      <span
                        className="inline [&_p]:inline [&_strong]:font-semibold"
                        dangerouslySetInnerHTML={{ __html: sanitizeHtml(j.requirements) }}
                      />
                    </div>
                  )}

                  {j.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {j.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-border/70 bg-muted/30 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-4">
                  <span className="text-xs text-muted-foreground">
                    Posted {new Date(j.createdAt).toLocaleDateString()}
                  </span>
                  <Button onClick={() => setApplying(j)} className="gap-1.5 rounded-xl font-semibold shadow-none">
                    <Send className="h-3.5 w-3.5" />
                    Apply Now
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </PublicContainer>

      <Dialog open={!!applying} onOpenChange={(o) => !o && setApplying(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Apply for {applying?.title}</DialogTitle>
            <DialogDescription>
              {applying?.business?.businessName} · {applying ? formatPayTerms(applying.payType, applying.payAmount) : ""}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitApplication} className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Full Name *" className="sm:col-span-2">
              <Input value={applicantName} onChange={(e) => setApplicantName(e.target.value)} required placeholder="Your full name" />
            </Field>
            <Field label="Phone Number *">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+880 1XXX-XXXXXX" />
            </Field>
            <Field label="Email Address *">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
            </Field>
            <Field label="Years of Experience">
              <Input type="number" min={0} max={60} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} />
            </Field>
            <Field label="NID Number (optional)">
              <Input value={nidNumber} onChange={(e) => setNidNumber(e.target.value)} placeholder="National ID" />
            </Field>
            <Field label="Your Skills (comma separated)" className="sm:col-span-2">
              <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="e.g. AC Repair, Wiring, Pipe Fitting" />
            </Field>
            <Field label="Preferred Work Areas (comma separated)" className="sm:col-span-2">
              <Input value={areasText} onChange={(e) => setAreasText(e.target.value)} placeholder="e.g. Banani, Gulshan, Mirpur" />
            </Field>
            <Field label="Short Cover Note" className="sm:col-span-2">
              <Textarea rows={3} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Tell the agency about your past work…" />
            </Field>
            <DialogFooter className="sm:col-span-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setApplying(null)}>Cancel</Button>
              <Button type="submit" disabled={applyMut.isPending} className="gap-1.5">
                {applyMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                Submit Application
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
