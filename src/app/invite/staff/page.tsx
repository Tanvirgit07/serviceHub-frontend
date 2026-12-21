"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import { Briefcase, Building2, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { roleLabel, staffInviteApi, type StaffInviteInfo } from "@/features/staff/api";

function StaffInviteContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const token = sp.get("token") ?? "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invite, setInvite] = useState<StaffInviteInfo | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Missing invitation token. Ask your agency manager for a fresh invite link.");
      setLoading(false);
      return;
    }
    staffInviteApi
      .get(token)
      .then((data) => {
        setInvite(data);
        setName(data.name ?? "");
        setPhone(data.phone ?? "");
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "This invitation link is invalid or expired.");
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      toast.error("Password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await staffInviteApi.accept({
        token,
        password,
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      toast.success("Account activated! Signing you in…");
      const login = await signIn("credentials", {
        email: res.account.email,
        password,
        redirect: false,
      });
      if (login?.ok) {
        router.replace("/staff");
        router.refresh();
      } else {
        router.replace("/signin");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not activate your account.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4">
        <div className="w-full max-w-md rounded-md border border-border/80 bg-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3.5">
            <div className="h-11 w-11 shrink-0 animate-pulse rounded-md bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-muted" />
              <div className="h-3 w-24 animate-pulse rounded bg-muted/60" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-6 w-52 animate-pulse rounded bg-muted" />
            <div className="h-4 w-full animate-pulse rounded bg-muted/60" />
          </div>
          <div className="space-y-3.5 pt-1">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-24 animate-pulse rounded bg-muted/60" />
                <div className="h-10 w-full animate-pulse rounded-md bg-muted/50" />
              </div>
            ))}
            <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !invite) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4">
        <div className="w-full max-w-md rounded-md border border-border/80 bg-card p-6 sm:p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold">Invitation unavailable</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{error}</p>
          <Button asChild className="mt-5 h-10 w-full rounded-md">
            <Link href="/signin">Go to Sign In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4">
      <div className="w-full max-w-md rounded-md border border-border/80 bg-card p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-3 rounded-md border border-border/70 bg-muted/30 p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{invite.businessName}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Badge variant="secondary" className="gap-1 rounded-sm text-[11px]">
                <Briefcase className="h-3 w-3" />
                {roleLabel(invite.role)}
              </Badge>
              {invite.city && <span>· {invite.city}</span>}
            </div>
          </div>
        </div>

        <h1 className="text-xl font-bold tracking-tight">Activate your Staff Portal</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Set a password for <span className="font-medium text-foreground">{invite.email}</span> to view your assigned jobs and earnings.
        </p>

        <form onSubmit={handleAccept} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">Full Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required className="h-10 rounded-md" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">Phone Number</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+880 1XXX-XXXXXX" className="h-10 rounded-md" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">Create Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters with a letter & number"
              required
              className="h-10 rounded-md"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-foreground">Confirm Password</label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              required
              className="h-10 rounded-md"
            />
          </div>

          <Button type="submit" disabled={submitting} className="mt-2 h-10 w-full gap-2 rounded-md font-semibold">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Activate &amp; Open Staff Portal
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function StaffInvitePage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-muted/20 p-4"><div className="h-[460px] w-full max-w-md animate-pulse rounded-md border bg-card" /></div>}>
      <StaffInviteContent />
    </Suspense>
  );
}
