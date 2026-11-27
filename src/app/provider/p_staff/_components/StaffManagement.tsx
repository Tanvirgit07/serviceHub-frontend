"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Briefcase, Loader2, Mail, Pencil, Phone, Plus, RefreshCw, Search, Send, Star, Trash2, UserCheck, UserMinus, Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { Field } from "@/components/provider/FormBits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_STAFF, STAFF_KEY, STAFF_ROLES, STAFF_STATUSES, StaffMember, StaffRole, StaffStatus } from "@/data/provider/businessData";
import { getStoredOrders, OrderItem } from "@/data/ordersData";
import { formatDate, getInitials } from "@/data/customerData";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import { statusToApi, toStaffInput, toStaffMember } from "@/features/business/adapter";
import { useBusiness, useStaff, useStaffMutations } from "@/features/business/hooks";

const STATUS_VARIANT: Record<StaffStatus, "success" | "warning" | "muted"> = { Active: "success", "On leave": "warning", Inactive: "muted" };
const EMPTY: Omit<StaffMember, "id"> = { name: "", role: "Technician", phone: "", email: "", status: "Active", avatar: "", services: 0, rating: 5, jobs: 0, joined: "2026-11-26" };

export default function StaffManagement() {
  const [dummyStaff, setStaff, dummyHydrated] = useStored<StaffMember[]>(STAFF_KEY, INITIAL_STAFF);
  // Live mode (NEXT_PUBLIC_USE_BACKEND_BUSINESS=true): the team comes from the API.
  const live = USE_BACKEND_BUSINESS;
  const biz = useBusiness();
  const apiStaff = useStaff(!!biz.data);
  const mut = useStaffMutations();
  const saving = mut.create.isPending || mut.update.isPending || mut.remove.isPending;
  const staff = useMemo(() => (live ? (apiStaff.data ?? []).map(toStaffMember) : dummyStaff), [live, apiStaff.data, dummyStaff]);
  const hydrated = live ? apiStaff.isSuccess : dummyHydrated;
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"ALL" | StaffRole>("ALL");
  const [form, setForm] = useState<(Omit<StaffMember, "id"> & { id?: string }) | null>(null);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const [detail, setDetail] = useState<StaffMember | null>(null);

  useEffect(() => { if (!live) setOrders(getStoredOrders()); }, [live]);

  const list = useMemo(() => staff.filter((s) => (role === "ALL" || s.role === role) && (!q.trim() || `${s.name} ${s.email} ${s.role}`.toLowerCase().includes(q.toLowerCase()))), [staff, q, role]);
  const active = staff.filter((s) => s.status === "Active").length;
  const avg = !live && staff.length ? (staff.reduce((a, s) => a + s.rating, 0) / staff.length).toFixed(1) : "—";
  const onLeave = staff.filter((s) => s.status === "On leave").length;

  const submit = () => {
    if (!form) return;
    if (live) {
      if (form.name.trim().length < 2) return toast.error("Please enter the person's full name (at least 2 letters).");
      if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return toast.error("That email address does not look right.");
      const done = { onSuccess: () => setForm(null) };
      if (form.id) mut.update.mutate({ id: form.id, data: toStaffInput(form) }, done);
      else mut.create.mutate(toStaffInput(form), done);
      return;
    }
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) return toast.error("Enter a name and a valid email");
    if (form.id) {
      setStaff((p) => p.map((s) => (s.id === form.id ? { ...(form as StaffMember) } : s)));
      toast.success("Staff member updated");
    } else {
      setStaff((p) => [{ ...form, id: `st-${Date.now()}`, avatar: form.avatar || `https://i.pravatar.cc/150?u=${encodeURIComponent(form.email)}` }, ...p]);
      toast.success("Staff member added");
    }
    setForm(null);
  };

  const assignments = (s: StaffMember) => {
    const idx = staff.findIndex((x) => x.id === s.id);
    return orders.filter((o) => (o.status === "PENDING" || o.status === "CONFIRMED") && s.services > 0).filter((_, i) => (i + idx) % 2 === 0);
  };

  if (live && biz.isLoading) return <DashboardPage><div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your team…</div></DashboardPage>;
  if (live && biz.isError) return <DashboardPage><EmptyState icon={Users} title="We could not load your business" description={biz.error?.message || "Please check your connection and try again."} action={<Button onClick={() => biz.refetch()} className="gap-2"><RefreshCw className="h-4 w-4" />Try again</Button>} /></DashboardPage>;
  if (live && !biz.data) return <DashboardPage><EmptyState icon={Users} title="Register your business first" description="You need a business profile before you can add team members." action={<Button asChild><Link href="/provider/p_profile">Go to Business Profile</Link></Button>} /></DashboardPage>;
  if (live && apiStaff.isError) return <DashboardPage><EmptyState icon={Users} title="We could not load your team" description={apiStaff.error?.message || "Please try again."} action={<Button onClick={() => apiStaff.refetch()} className="gap-2"><RefreshCw className="h-4 w-4" />Try again</Button>} /></DashboardPage>;

  return (
    <DashboardPage>
      <PageHeader title="Staff Management" description="Your team, roles and who is working on what."
        actions={<Button className="gap-1.5 rounded-xl" onClick={() => setForm({ ...EMPTY })}><Plus className="h-4 w-4" />Add staff</Button>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Team members" value={staff.length} icon={Users} />
        <StatCard label="Active now" value={active} icon={UserCheck} tone="emerald" />
        {live ? (
          <>
            <StatCard label="On leave" value={onLeave} icon={UserMinus} tone="amber" />
            <StatCard label="Inactive" value={staff.length - active - onLeave} icon={UserMinus} />
          </>
        ) : (
          <>
            <StatCard label="On leave / inactive" value={staff.length - active} icon={UserMinus} tone="amber" />
            <StatCard label="Average rating" value={avg} icon={Star} tone="amber" />
          </>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, email or role" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", ...STAFF_ROLES] as const).map((r) => (
            <button key={r} onClick={() => setRole(r)} className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${role === r ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>{r === "ALL" ? "All roles" : r}</button>
          ))}
        </div>
      </div>

      {!hydrated ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your team…</div> : staff.length === 0 && live ? (
        <EmptyState icon={Users} title="No team members yet" description="Add the people who work with you — managers, technicians, cleaners and support." action={<Button onClick={() => setForm({ ...EMPTY })}>Add your first team member</Button>} />
      ) : list.length === 0 ? (
        <EmptyState icon={Users} title="No team members found" description="Try another search or add a new member." action={<Button onClick={() => setForm({ ...EMPTY })}>Add staff</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => (
            <div key={s.id} className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-start gap-3">
                <Avatar className="h-12 w-12 border border-border"><AvatarImage src={s.avatar || undefined} alt={s.name} /><AvatarFallback className="bg-primary/10 font-bold text-primary">{getInitials(s.name)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <button onClick={() => setDetail(s)} className="truncate text-left text-sm font-semibold hover:text-primary hover:underline">{s.name}</button>
                  <p className="text-xs text-muted-foreground">{s.role}</p>
                  <Badge variant={STATUS_VARIANT[s.status]} className="mt-1.5">{s.status}</Badge>
                </div>
              </div>
              <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <p className="flex items-center gap-2 truncate"><Mail className="h-3.5 w-3.5" />{s.email || "No email added"}</p>
                <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{s.phone || "No phone added"}</p>
              </div>
              {!live && <div className="mt-4 grid grid-cols-3 divide-x divide-border/60 rounded-xl bg-muted/40 py-2.5 text-center">
                <div><p className="text-sm font-bold">{s.services}</p><p className="text-[10px] text-muted-foreground">Services</p></div>
                <div><p className="flex items-center justify-center gap-0.5 text-sm font-bold"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{s.rating.toFixed(1)}</p><p className="text-[10px] text-muted-foreground">Rating</p></div>
                <div><p className="text-sm font-bold">{s.jobs}</p><p className="text-[10px] text-muted-foreground">Jobs</p></div>
              </div>}
              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 gap-1.5 rounded-lg" onClick={() => setForm({ ...s })}><Pencil className="h-3.5 w-3.5" />Edit</Button>
                <Button variant="outline" size="sm" className="rounded-lg text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setRemoving(s)} aria-label={`Remove ${s.name}`}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / edit */}
      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{form?.id ? "Edit team member" : "Add team member"}</DialogTitle><DialogDescription>Staff do not need their own account; you assign jobs to them.</DialogDescription></DialogHeader>
          {form && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" className="sm:col-span-2"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Sajid Hasan" /></Field>
              <Field label={live ? "Email (optional)" : "Email"}><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
              <Field label={live ? "Phone (optional)" : "Phone"}><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+880 1XXX-XXXXXX" /></Field>
              <Field label="Role">
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as StaffRole })}>
                  <SelectTrigger aria-label="Role"><SelectValue /></SelectTrigger>
                  <SelectContent>{STAFF_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="Status">
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as StaffStatus })}>
                  <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
                  <SelectContent>{STAFF_STATUSES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              {!live && <Field label="Services assigned" className="sm:col-span-2"><Input type="number" min={0} value={form.services} onChange={(e) => setForm({ ...form, services: Number(e.target.value) })} /></Field>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setForm(null)} disabled={saving}>Cancel</Button><Button onClick={submit} disabled={saving}>{saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}{form?.id ? "Save changes" : "Add member"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove */}
      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Remove {removing?.name}?</DialogTitle><DialogDescription>They will lose access to assignments. You can deactivate instead to keep their history.</DialogDescription></DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" disabled={saving} onClick={() => { if (live) { if (removing) mut.update.mutate({ id: removing.id, data: { status: statusToApi("Inactive") }, message: "Staff member deactivated" }, { onSuccess: () => setRemoving(null) }); return; } if (removing) { setStaff((p) => p.map((s) => (s.id === removing.id ? { ...s, status: "Inactive" } : s))); toast.success("Staff member deactivated"); } setRemoving(null); }}>Deactivate instead</Button>
            <Button variant="destructive" disabled={saving} onClick={() => { if (live) { if (removing) mut.remove.mutate(removing.id, { onSuccess: () => setRemoving(null) }); return; } if (removing) { setStaff((p) => p.filter((s) => s.id !== removing.id)); toast.success("Staff member removed"); } setRemoving(null); }}>Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail sheet */}
      <Sheet open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {detail && (
            <>
              <SheetHeader className="text-left">
                <div className="flex items-center gap-3">
                  <Avatar className="h-14 w-14"><AvatarImage src={detail.avatar || undefined} /><AvatarFallback>{getInitials(detail.name)}</AvatarFallback></Avatar>
                  <div><SheetTitle>{detail.name}</SheetTitle><SheetDescription>{detail.role} · joined {formatDate(detail.joined)}</SheetDescription></div>
                </div>
              </SheetHeader>
              <div className="mt-5 space-y-5">
                <div className="space-y-1.5 rounded-xl bg-muted/40 p-4 text-sm">
                  <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{detail.email || "No email added"}</p>
                  <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{detail.phone || "No phone added"}</p>
                  {!live && <p className="flex items-center gap-2"><Briefcase className="h-4 w-4 text-muted-foreground" />{detail.jobs} jobs completed · {detail.rating.toFixed(1)} rating</p>}
                </div>
                {!live && <div>
                  <h3 className="mb-2 text-sm font-semibold">Upcoming assignments</h3>
                  {assignments(detail).length === 0 ? <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">No upcoming assignments.</p> : (
                    <ul className="space-y-2">
                      {assignments(detail).map((o) => (
                        <li key={o.id} className="rounded-xl border border-border p-3 text-xs">
                          <p className="font-semibold">{o.serviceTitle}</p>
                          <p className="text-muted-foreground">{o.orderNumber} · {formatDate(o.scheduledDate)} · {o.scheduledTimeSlot}</p>
                          <p className="text-muted-foreground">{o.customer.address}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>}
                {!live && <Button variant="outline" className="w-full gap-2" onClick={() => toast.success(`Invitation sent to ${detail.email}`)}><Send className="h-4 w-4" />Send invite email</Button>}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </DashboardPage>
  );
}
