"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Briefcase, Check, Copy, Loader2, MapPin, Pause, Play, Plus, Trash2, UserCheck, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/customer/EmptyState";
import { Field } from "@/components/provider/FormBits";
import { businessKeys } from "@/features/business/hooks";
import {
  formatPayTerms,
  jobsApi,
  roleLabel,
  STAFF_ROLE_OPTIONS,
  type PublicJobPost,
  type StaffRoleCode,
} from "@/features/staff/api";

interface Props {
  businessType?: "INDIVIDUAL" | "COMPANY";
  businessStatus?: string;
}

export default function JobsHiringTab({ businessType, businessStatus }: Props) {
  const qc = useQueryClient();
  const isVerifiedCompany = businessType === "COMPANY" && businessStatus === "VERIFIED";

  const jobsQ = useQuery({
    queryKey: ["provider", "jobs"],
    queryFn: jobsApi.listProvider,
    enabled: businessType === "COMPANY",
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<StaffRoleCode>("TECHNICIAN");
  const [skillsText, setSkillsText] = useState("");
  const [areasText, setAreasText] = useState("");
  const [payAmount, setPayAmount] = useState("40");
  const [openings, setOpenings] = useState("2");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");

  const [selectedJob, setSelectedJob] = useState<PublicJobPost | null>(null);
  const [hiredInviteUrl, setHiredInviteUrl] = useState<string | null>(null);

  const appsQ = useQuery({
    queryKey: ["provider", "job-apps", selectedJob?.id],
    queryFn: () => jobsApi.listApplications(selectedJob!.id),
    enabled: !!selectedJob,
  });

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ["provider", "jobs"] });
    qc.invalidateQueries({ queryKey: ["provider", "job-apps", selectedJob?.id] });
    qc.invalidateQueries({ queryKey: [...businessKeys.staff] });
    qc.invalidateQueries({ queryKey: [...businessKeys.payroll] });
  };

  const createMut = useMutation({
    mutationFn: jobsApi.createProvider,
    onSuccess: () => {
      toast.success("Job circular published on the public /jobs board!");
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setRequirements("");
      refreshAll();
    },
    onError: (e: Error) => toast.error(e.message || "Could not create job circular"),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "OPEN" | "PAUSED" | "CLOSED" }) =>
      jobsApi.updateProvider(id, { status }),
    onSuccess: () => {
      toast.success("Job status updated");
      refreshAll();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: jobsApi.deleteProvider,
    onSuccess: () => {
      toast.success("Job circular deleted");
      refreshAll();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const decideMut = useMutation({
    mutationFn: ({ appId, status }: { appId: string; status: "SHORTLISTED" | "HIRED" | "REJECTED" }) =>
      jobsApi.decideApplication(appId, { status }),
    onSuccess: (res, vars) => {
      if (vars.status === "HIRED") {
        toast.success("Applicant hired & added to your team!");
        if (res.inviteUrl) setHiredInviteUrl(res.inviteUrl);
      } else {
        toast.success(`Application ${vars.status.toLowerCase()}`);
      }
      refreshAll();
    },
    onError: (e: Error) => toast.error(e.message || "Could not update application"),
  });

  if (businessType !== "COMPANY") {
    return (
      <EmptyState
        icon={Briefcase}
        title="Agency accounts only"
        description="Job circulars and public staff hiring are available for Agency / Company accounts. Switch your Business Type in Business Profile if you manage a team."
      />
    );
  }

  if (!isVerifiedCompany) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Verification required to post jobs"
        description="Once your agency is verified by the ServiceHub team, you can publish public job circulars on /jobs and hire staff directly."
      />
    );
  }

  const jobs = jobsQ.data ?? [];

  const submitJob = () => {
    if (title.trim().length < 3 || description.trim().length < 10) {
      toast.error("Please enter a job title and description (at least 10 characters).");
      return;
    }
    createMut.mutate({
      title: title.trim(),
      role,
      skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
      workAreas: areasText.split(",").map((s) => s.trim()).filter(Boolean),
      payType: "PERCENTAGE",
      payAmount: Math.min(100, Math.max(0, Number(payAmount) || 40)),
      openings: Math.max(1, Number(openings) || 1),
      description: description.trim(),
      requirements: requirements.trim(),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Hiring & Job Circulars</h2>
          <p className="text-xs text-muted-foreground">
            Publish openings to the public <span className="font-medium text-foreground">/jobs</span> board and hire verified technicians into your team.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold">
          <Plus className="h-4 w-4" />
          Post Job Circular
        </Button>
      </div>

      {jobsQ.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job circulars yet"
          description="Need more technicians, plumbers, or cleaners? Post a job circular so candidates can apply online."
          action={<Button onClick={() => setCreateOpen(true)} className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"><Plus className="h-4 w-4" />Post your first job</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((j) => (
            <div key={j.id} className="flex flex-col justify-between rounded-md border border-border/80 bg-card p-5">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">{j.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {roleLabel(j.role)} · {formatPayTerms(j.payType, j.payAmount)}
                    </p>
                  </div>
                  <Badge variant={j.status === "OPEN" ? "default" : j.status === "MODERATED" ? "danger" : "secondary"} className="rounded">
                    {j.status}
                  </Badge>
                </div>

                <div
                  className="line-clamp-2 text-xs leading-relaxed text-muted-foreground [&_p]:m-0"
                  dangerouslySetInnerHTML={{ __html: j.description }}
                />

                <div className="flex flex-wrap gap-1.5 text-xs">
                  <Badge variant="outline" className="rounded">
                    Openings: {j.filledCount}/{j.openings} filled
                  </Badge>
                  <Badge variant="outline" className="rounded">
                    {j.applicationsCount ?? 0} applicants
                  </Badge>
                  {j.workAreas.slice(0, 3).map((a) => (
                    <Badge key={a} variant="secondary" className="gap-1 rounded text-[11px]">
                      <MapPin className="h-3 w-3" />
                      {a}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                <Button size="sm" onClick={() => setSelectedJob(j)} className="h-8 gap-1.5 rounded-md px-3 text-xs font-semibold">
                  <Users className="h-3.5 w-3.5" />
                  Applicants ({j.applicationsCount ?? 0})
                </Button>
                <div className="flex items-center gap-1.5">
                  {j.status === "OPEN" && (
                    <Button size="sm" variant="outline" onClick={() => updateMut.mutate({ id: j.id, status: "PAUSED" })} className="h-8 gap-1 rounded-md px-2.5 text-xs">
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </Button>
                  )}
                  {j.status === "PAUSED" && (
                    <Button size="sm" variant="outline" onClick={() => updateMut.mutate({ id: j.id, status: "OPEN" })} className="h-8 gap-1 rounded-md px-2.5 text-xs">
                      <Play className="h-3.5 w-3.5" />
                      Reopen
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deleteMut.mutate(j.id)}
                    className="h-8 w-8 rounded-md p-0 text-rose-600 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Job Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Post a Staff Job Circular</DialogTitle>
            <DialogDescription>This will appear publicly on /jobs so skilled workers can apply.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Job Title" className="sm:col-span-2">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior AC & Fridge Technician" />
            </Field>
            <Field label="Role">
              <Select value={role} onValueChange={(v) => setRole(v as StaffRoleCode)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STAFF_ROLE_OPTIONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Openings (people needed)">
              <Input type="number" min={1} max={100} value={openings} onChange={(e) => setOpenings(e.target.value)} />
            </Field>
            <Field label="Staff Commission Share (%)" className="sm:col-span-2">
              <Input type="number" min={0} max={100} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="40" />
            </Field>
            <Field label="Required Skills (comma separated)" className="sm:col-span-2">
              <Input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="e.g. AC Repair, Gas Refill, Inverter Diagnostics" />
            </Field>
            <Field label="Work Areas (comma separated)" className="sm:col-span-2">
              <Input value={areasText} onChange={(e) => setAreasText(e.target.value)} placeholder="e.g. Banani, Gulshan, Uttara" />
            </Field>
            <Field label="Job Description" className="sm:col-span-2">
              <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe daily responsibilities and shift hours…" />
            </Field>
            <Field label="Requirements (optional)" className="sm:col-span-2">
              <Textarea rows={2} value={requirements} onChange={(e) => setRequirements(e.target.value)} placeholder="e.g. Minimum 1 year experience, valid NID" />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={submitJob} disabled={createMut.isPending}>
              {createMut.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Publish Circular
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Applicants Sheet */}
      <Sheet open={!!selectedJob} onOpenChange={(o) => !o && setSelectedJob(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="text-left">
            <SheetTitle>Applicants — {selectedJob?.title}</SheetTitle>
            <SheetDescription>
              Approve & Hire an applicant to automatically add them to your team and generate their Staff Portal invite link.
            </SheetDescription>
          </SheetHeader>

          {hiredInviteUrl && (
            <div className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
              <p className="font-semibold text-emerald-700">Staff account invite link generated!</p>
              <p className="mt-1 break-all text-muted-foreground">{hiredInviteUrl}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2 h-8 gap-1.5 rounded-md text-xs"
                onClick={() => {
                  navigator.clipboard.writeText(hiredInviteUrl);
                  toast.success("Invite link copied");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Invite Link
              </Button>
            </div>
          )}

          <div className="mt-5 space-y-3">
            {appsQ.isLoading ? (
              <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading applicants…</div>
            ) : (appsQ.data ?? []).length === 0 ? (
              <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">No applications yet.</p>
            ) : (
              (appsQ.data ?? []).map((a) => (
                <div key={a.id} className="space-y-2.5 rounded-md border p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{a.applicantName}</p>
                      <p className="text-xs text-muted-foreground">{a.phone} · {a.email}</p>
                    </div>
                    <Badge variant={a.status === "HIRED" ? "default" : a.status === "REJECTED" ? "danger" : "secondary"}>
                      {a.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Experience: <span className="font-medium text-foreground">{a.experienceYears} yrs</span>
                    {a.nidNumber ? ` · NID: ${a.nidNumber}` : ""}
                  </p>
                  {a.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {a.skills.map((s) => <Badge key={s} variant="outline" className="text-[11px]">{s}</Badge>)}
                    </div>
                  )}
                  {a.coverNote && <p className="rounded-lg bg-muted/40 p-2.5 text-xs">{a.coverNote}</p>}

                  {a.status !== "HIRED" && a.status !== "REJECTED" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        disabled={decideMut.isPending}
                        onClick={() => decideMut.mutate({ appId: a.id, status: "HIRED" })}
                        className="gap-1 rounded-lg"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Approve & Hire
                      </Button>
                      {a.status !== "SHORTLISTED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={decideMut.isPending}
                          onClick={() => decideMut.mutate({ appId: a.id, status: "SHORTLISTED" })}
                          className="gap-1 rounded-lg"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Shortlist
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={decideMut.isPending}
                        onClick={() => decideMut.mutate({ appId: a.id, status: "REJECTED" })}
                        className="gap-1 rounded-lg text-rose-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
