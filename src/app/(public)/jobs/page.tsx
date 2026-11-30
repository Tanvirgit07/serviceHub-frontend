"use client";

import React, { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Briefcase, Building2, CheckCircle2, Loader2, MapPin, Search, Send, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/customer/EmptyState";
import { Field } from "@/components/provider/FormBits";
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-muted/40 p-6 sm:p-10">
        <Badge variant="secondary" className="mb-3 gap-1.5">
          <Briefcase className="h-3.5 w-3.5" />
          ServiceHub Careers & Agency Hiring
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Find Technician & Staff Jobs</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Verified service agencies on ServiceHub are hiring skilled technicians, plumbers, electricians, cleaners, and support staff. Apply directly and get your Staff Portal invite once hired.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by job title or agency name…"
              className="h-11 rounded-xl bg-background pl-9"
            />
          </div>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger className="h-11 rounded-xl bg-background">
              <SelectValue placeholder="All roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Roles</SelectItem>
              {STAFF_ROLE_OPTIONS.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Filter by area (e.g. Banani)"
            className="h-11 rounded-xl bg-background"
          />
        </div>
      </div>

      {jobsQ.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading open positions…
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No matching job circulars right now"
          description="Try clearing your filters or check back soon as verified agencies post new openings."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {jobs.map((j) => (
            <div key={j.id} className="flex flex-col justify-between rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{j.title}</h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Building2 className="h-3.5 w-3.5 text-primary" />
                        {j.business?.businessName ?? "Verified Agency"}
                      </span>
                      {j.business && j.business.ratingCount > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {j.business.ratingAvg.toFixed(1)}
                        </span>
                      )}
                      {j.business?.city && <span>· {j.business.city}</span>}
                    </div>
                  </div>
                  <Badge variant="secondary">{roleLabel(j.role)}</Badge>
                </div>

                <p className="text-sm text-muted-foreground line-clamp-3">{j.description}</p>
                {j.requirements && (
                  <p className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">Requirements:</span> {j.requirements}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="font-semibold text-emerald-700 border-emerald-500/30 bg-emerald-500/10">
                    {formatPayTerms(j.payType, j.payAmount)}
                  </Badge>
                  <Badge variant="outline" className="gap-1">
                    <Users className="h-3 w-3" />
                    {j.remainingOpenings} opening{j.remainingOpenings === 1 ? "" : "s"} left
                  </Badge>
                  {j.workAreas.slice(0, 3).map((a) => (
                    <Badge key={a} variant="secondary" className="gap-1 text-[11px]">
                      <MapPin className="h-3 w-3" />
                      {a}
                    </Badge>
                  ))}
                </div>

                {j.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {j.skills.map((s) => (
                      <Badge key={s} variant="outline" className="text-[11px]">{s}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t pt-4">
                <span className="text-xs text-muted-foreground">
                  Posted {new Date(j.createdAt).toLocaleDateString()}
                </span>
                <Button onClick={() => setApplying(j)} className="gap-1.5 rounded-xl">
                  <Send className="h-4 w-4" />
                  Apply Now
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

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
