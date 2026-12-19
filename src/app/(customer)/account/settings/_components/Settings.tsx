"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, Globe, KeyRound, Lock, ShieldCheck, BadgeCheck, Bell, Eye, EyeOff, LogOut, Monitor, Shield, Smartphone, Trash2, UserX, Laptop } from "lucide-react";
import { useLogout } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { cn } from "@/lib/utils";
import { readStorage, writeStorage } from "@/data/customerData";
import { USE_BACKEND_ACCOUNT } from "@/lib/flags";
import { useChangePassword, usePreferences, useUpdatePreferences } from "@/features/account/hooks";
import { CURRENCY_LIST, useCurrency, type CurrencyCode } from "@/lib/currency";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TABS = [
  { id: "security", label: "Security", icon: Shield },
  { id: "currency", label: "Currency", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy", icon: Eye },
  { id: "sessions", label: "Sessions", icon: Monitor },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
] as const;
type TabId = (typeof TABS)[number]["id"];

const PREFS_KEY = "servicehub_customer_settings_v1";
const DEFAULT_PREFS = {
  topics: { booking: true, payment: true, messages: true, promotions: false },
  channels: { email: true, sms: false, push: true },
  privacy: { showProfile: true, analytics: false },
};

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-base font-bold">{title}</h2>
      {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

const SESSIONS = [
  { id: "s1", device: "Chrome on Ubuntu", location: "Dhaka, BD", last: "Active now", icon: Laptop, current: true },
  { id: "s2", device: "Safari on iPhone 15", location: "Dhaka, BD", last: "2 hours ago", icon: Smartphone, current: false },
  { id: "s3", device: "Edge on Windows 11", location: "Chattogram, BD", last: "3 days ago", icon: Monitor, current: false },
];

export default function Settings() {
  const { logout } = useLogout();
  const { currency, manual, country, setCurrency, resetAuto } = useCurrency();
  const [tab, setTab] = useState<TabId>("security");
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [verified, setVerified] = useState({ email: true, phone: false });
  const [sessions, setSessions] = useState(SESSIONS);
  const [confirm, setConfirm] = useState<null | "deactivate" | "delete">(null);
  const [typed, setTyped] = useState("");

  // Real backend (NEXT_PUBLIC_USE_BACKEND_ACCOUNT=true): password + preferences use the API
  const remotePrefs = usePreferences();
  const savePrefs = useUpdatePreferences();
  const changePasswordMutation = useChangePassword();

  useEffect(() => { if (!USE_BACKEND_ACCOUNT) setPrefs({ ...DEFAULT_PREFS, ...readStorage(PREFS_KEY, DEFAULT_PREFS) }); }, []);

  useEffect(() => {
    const p = remotePrefs.data;
    if (!USE_BACKEND_ACCOUNT || !p) return;
    setPrefs({
      topics: { booking: p.notifications.booking, payment: p.notifications.payment, messages: p.notifications.messages, promotions: p.notifications.promotions },
      channels: { email: p.notifications.email, sms: p.notifications.sms, push: p.notifications.push },
      privacy: { showProfile: p.privacy.showProfile, analytics: p.privacy.analytics },
    });
  }, [remotePrefs.data]);

  const updatePrefs = (next: typeof DEFAULT_PREFS) => {
    const previous = prefs;
    setPrefs(next);
    if (!USE_BACKEND_ACCOUNT) { writeStorage(PREFS_KEY, next); return; }
    savePrefs.mutate(
      { notifications: { ...next.topics, ...next.channels }, privacy: next.privacy },
      { onSuccess: () => toast.success("Preferences saved"), onError: () => setPrefs(previous) },
    );
  };

  const score = strength(pw.next);
  const meter = ["Too weak", "Weak", "Fair", "Good", "Strong"][score];

  const changePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.current) return toast.error("Enter your current password.");
    if (pw.next.length < 8) return toast.error("New password must be at least 8 characters.");
    if (pw.next !== pw.confirm) return toast.error("Passwords do not match.");
    if (pw.next === pw.current) return toast.error("New password must differ from the current one.");
    if (USE_BACKEND_ACCOUNT) {
      if (!/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) return toast.error("Password must contain a letter and a number.");
      changePasswordMutation.mutate(
        { currentPassword: pw.current, newPassword: pw.next },
        { onSuccess: () => setPw({ current: "", next: "", confirm: "" }) },
      );
      return;
    }
    setPw({ current: "", next: "", confirm: "" });
    toast.success("Password changed successfully");
  };

  const confirmAction = () => {
    if (typed !== "DELETE") return;
    toast.success(confirm === "delete" ? "Account deletion requested. We'll email you shortly." : "Account deactivation requested.");
    setConfirm(null);
    setTyped("");
  };

  return (
    <AccountPage>
      <PageHeader title="Account Settings" description="Control your security, notifications and privacy." />

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border/80 bg-muted/50 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              tab === t.id
                ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <t.icon className="h-3.5 w-3.5" />{t.label}
          </button>
        ))}
      </div>

      {tab === "security" && (
        <>
          <Card title="Change password" description="Use a strong password you don't use elsewhere.">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
              <form onSubmit={changePassword} className="grid content-start gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pw-cur" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Current password</Label>
                  <Input id="pw-cur" type={showPw ? "text" : "password"} className="h-10 rounded-lg border-border/80 bg-muted/35 text-sm focus-visible:bg-background" placeholder="Enter your current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="pw-new" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">New password</Label>
                    <button type="button" onClick={() => setShowPw((v) => !v)} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                      {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{showPw ? "Hide" : "Show"}
                    </button>
                  </div>
                  <Input id="pw-new" type={showPw ? "text" : "password"} className="h-10 rounded-lg border-border/80 bg-muted/35 text-sm focus-visible:bg-background" placeholder="At least 8 characters" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
                  {pw.next && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= score ? (score <= 1 ? "bg-rose-500" : score <= 2 ? "bg-amber-500" : "bg-emerald-500") : "bg-muted")} />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{meter}</p>
                    </div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pw-conf" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Confirm new password</Label>
                  <Input id="pw-conf" type={showPw ? "text" : "password"} className="h-10 rounded-lg border-border/80 bg-muted/35 text-sm focus-visible:bg-background" placeholder="Re-enter the new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
                </div>
                <Button
                  type="submit"
                  disabled={USE_BACKEND_ACCOUNT && changePasswordMutation.isPending}
                  className="mt-1 h-10 w-full gap-2 rounded-lg bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 sm:w-fit"
                >
                  <KeyRound className="h-4 w-4" />Update password
                </Button>
              </form>

              {/* Password guide */}
              <aside className="self-start rounded-xl border border-border/70 bg-muted/35 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"><ShieldCheck className="h-4 w-4" /></span>
                  <div>
                    <p className="text-sm font-bold">Keep your account safe</p>
                    <p className="text-xs text-muted-foreground">Your password should meet these rules</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {[
                    { ok: pw.next.length >= 8, label: "At least 8 characters" },
                    { ok: /[A-Z]/.test(pw.next) && /[a-z]/.test(pw.next), label: "Upper and lower case letters" },
                    { ok: /\d/.test(pw.next), label: "At least one number" },
                    { ok: /[^A-Za-z0-9]/.test(pw.next), label: "At least one symbol (e.g. ! @ #)" },
                    { ok: !!pw.confirm && pw.next === pw.confirm, label: "Both passwords match" },
                  ].map((r) => (
                    <li key={r.label} className={cn("flex items-center gap-2.5 text-xs transition-colors", r.ok ? "font-medium text-foreground" : "text-muted-foreground")}>
                      <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors", r.ok ? "border-emerald-500 bg-emerald-500 text-white" : "border-border bg-background")}>
                        {r.ok && <Check className="h-2.5 w-2.5" />}
                      </span>
                      {r.label}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-border/70 bg-background p-3.5 text-xs leading-relaxed text-muted-foreground">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground" />
                  Never share your password with anyone, including ServiceHub support. We will never ask for it.
                </div>
              </aside>
            </div>
          </Card>

          <Card title="Verification" description="Verified contact details help providers and support reach you.">
            <div className="divide-y divide-border/60">
              {(["email", "phone"] as const).map((k) => (
                <div key={k} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-medium capitalize">{k === "email" ? "Email address" : "Phone number"}</p>
                    <p className="text-xs text-muted-foreground">{k === "email" ? "tanvir.ahmed@example.com" : "+880 1712-345678"}</p>
                  </div>
                  {verified[k] ? (
                    <Badge variant="success"><BadgeCheck className="h-3 w-3" />Verified</Badge>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Badge variant="warning">Not verified</Badge>
                      <Button size="sm" variant="outline" onClick={() => { setVerified({ ...verified, [k]: true }); toast.success("Verification code sent — phone verified (demo)"); }}>Verify</Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {tab === "currency" && (
        <Card
          title="Currency & region"
          description="Prices automatically adapt to your country. You can choose a different display currency anytime."
        >
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">
                  {manual ? "Custom currency selected" : "Auto-detected by country"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {country
                    ? `Detected location: ${country.name} (${country.code})`
                    : "Detected from your browser timezone"}
                </p>
              </div>
              {manual && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    resetAuto();
                    toast.success("Currency reset to auto-detected country");
                  }}
                >
                  Auto-detect by country
                </Button>
              )}
            </div>

            <div className="max-w-xs space-y-2">
              <Label htmlFor="customer-currency">Display currency</Label>
              <Select
                value={currency}
                onValueChange={(v) => {
                  setCurrency(v as CurrencyCode);
                  toast.success(`Display currency changed to ${v}`);
                }}
              >
                <SelectTrigger id="customer-currency" aria-label="Display currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCY_LIST.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.symbol.trim()} · {c.code} — {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Note: Actual online gateway charges are processed in the platform checkout currency.
              </p>
            </div>
          </div>
        </Card>
      )}

      {tab === "notifications" && (
        <>
          <Card title="What to notify me about">
            <div className="divide-y divide-border/60">
              <ToggleRow label="Booking updates" hint="Accepted, rescheduled, completed" checked={prefs.topics.booking} onChange={(v) => updatePrefs({ ...prefs, topics: { ...prefs.topics, booking: v } })} />
              <ToggleRow label="Payment alerts" hint="Payment due, receipts and refunds" checked={prefs.topics.payment} onChange={(v) => updatePrefs({ ...prefs, topics: { ...prefs.topics, payment: v } })} />
              <ToggleRow label="Messages" hint="New messages from providers" checked={prefs.topics.messages} onChange={(v) => updatePrefs({ ...prefs, topics: { ...prefs.topics, messages: v } })} />
              <ToggleRow label="Promotions & offers" hint="Discounts and product news" checked={prefs.topics.promotions} onChange={(v) => updatePrefs({ ...prefs, topics: { ...prefs.topics, promotions: v } })} />
            </div>
          </Card>
          <Card title="Channels">
            <div className="divide-y divide-border/60">
              <ToggleRow label="Email" checked={prefs.channels.email} onChange={(v) => updatePrefs({ ...prefs, channels: { ...prefs.channels, email: v } })} />
              <ToggleRow label="Push notifications" checked={prefs.channels.push} onChange={(v) => updatePrefs({ ...prefs, channels: { ...prefs.channels, push: v } })} />
            </div>
          </Card>
        </>
      )}

      {tab === "privacy" && (
        <Card title="Privacy" description="Decide what is shared with providers and ServiceHub.">
          <div className="divide-y divide-border/60">
            <ToggleRow label="Show my profile to providers" hint="Providers can see your name and photo on booking requests" checked={prefs.privacy.showProfile} onChange={(v) => updatePrefs({ ...prefs, privacy: { ...prefs.privacy, showProfile: v } })} />
            <ToggleRow label="Share anonymous activity analytics" hint="Helps us improve ServiceHub" checked={prefs.privacy.analytics} onChange={(v) => updatePrefs({ ...prefs, privacy: { ...prefs.privacy, analytics: v } })} />
          </div>
        </Card>
      )}

      {tab === "sessions" && (
        <Card title="Active sessions" description="Devices currently signed in to your account.">
          <div className="divide-y divide-border/60">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center gap-3 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted"><s.icon className="h-5 w-5 text-muted-foreground" /></div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-medium">{s.device}{s.current && <Badge variant="success">This device</Badge>}</p>
                  <p className="text-xs text-muted-foreground">{s.location} · {s.last}</p>
                </div>
                {!s.current && (
                  <Button size="sm" variant="outline" onClick={() => { setSessions((p) => p.filter((x) => x.id !== s.id)); toast.success("Device logged out"); }}>Log out</Button>
                )}
              </div>
            ))}
          </div>
          {sessions.length > 1 && (
            <Button variant="outline" className="mt-4" onClick={() => { setSessions((p) => p.filter((x) => x.current)); toast.success("Logged out of all other devices"); }}>
              Log out of all other devices
            </Button>
          )}
        </Card>
      )}

      {tab === "danger" && (
        <section className="space-y-4 rounded-xl border border-rose-500/30 bg-rose-500/[0.03] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-rose-600"><AlertTriangle className="h-4 w-4" />Danger zone</h2>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-semibold">Log out</p><p className="text-xs text-muted-foreground">Sign out of ServiceHub on this device.</p></div>
            <Button variant="outline" className="gap-1.5" onClick={() => logout("/")}><LogOut className="h-4 w-4" />Log out</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-semibold">Deactivate account</p><p className="text-xs text-muted-foreground">Temporarily hide your account. You can reactivate by signing in.</p></div>
            <Button variant="outline" className="gap-1.5" onClick={() => setConfirm("deactivate")}><UserX className="h-4 w-4" />Deactivate</Button>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-sm font-semibold">Delete account</p><p className="text-xs text-muted-foreground">Permanently remove your data. This cannot be undone.</p></div>
            <Button variant="destructive" className="gap-1.5" onClick={() => setConfirm("delete")}><Trash2 className="h-4 w-4" />Delete account</Button>
          </div>
        </section>
      )}

      <Dialog open={!!confirm} onOpenChange={(o) => { if (!o) { setConfirm(null); setTyped(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{confirm === "delete" ? "Delete your account?" : "Deactivate your account?"}</DialogTitle>
            <DialogDescription>Type <span className="font-bold text-foreground">DELETE</span> to confirm this request.</DialogDescription>
          </DialogHeader>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="DELETE" />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirm(null); setTyped(""); }}>Cancel</Button>
            <Button variant="destructive" disabled={typed !== "DELETE"} onClick={confirmAction}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AccountPage>
  );
}
