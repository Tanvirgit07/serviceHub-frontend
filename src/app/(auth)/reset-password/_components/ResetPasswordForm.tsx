"use client";

import Logo from "@/components/shared/Logo";
import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Loader2, Lock, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { accountApi } from "@/features/account/api";
import { cn } from "@/lib/utils";

const rules = (pw: string, confirm: string) => [
  { ok: pw.length >= 8, label: "At least 8 characters" },
  { ok: /[A-Za-z]/.test(pw), label: "Contains a letter" },
  { ok: /\d/.test(pw), label: "Contains a number" },
  { ok: !!confirm && pw === confirm, label: "Both passwords match" },
];

/** Used for "Forgot password" links and for invited admin staff setting their first password. */
export default function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const checks = rules(password, confirm);
  const valid = checks.every((c) => c.ok);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return toast.error("Please meet all the password requirements.");
    setLoading(true);
    try {
      await accountApi.resetPassword({ token, password });
      setDone(true);
      toast.success("Password updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "This reset link is invalid or has expired");
    } finally {
      setLoading(false);
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="flex w-full flex-col rounded-2xl border border-border/80 bg-card p-7 shadow-md sm:p-9">{children}</div>
  );

  if (!token) {
    return shell(
      <div className="flex flex-col items-center space-y-3 text-center">
        <Logo href="/" size="lg" className="mb-1" />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-600"><TriangleAlert className="h-7 w-7" /></div>
        <h1 className="text-2xl font-bold tracking-tight">Reset link missing</h1>
        <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">This page needs the link from your email. Request a new one and try again.</p>
        <Button asChild className="mt-2 h-11 w-full"><Link href="/forgot-password">Request a new link</Link></Button>
      </div>,
    );
  }

  if (done) {
    return shell(
      <div className="flex flex-col items-center space-y-3 text-center">
        <Logo href="/" size="lg" className="mb-1" />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle2 className="h-7 w-7" /></div>
        <h1 className="text-2xl font-bold tracking-tight">Password updated</h1>
        <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">Your password has been changed and all other devices were signed out. You can sign in now.</p>
        <Button asChild className="mt-2 h-11 w-full"><Link href="/signin">Go to sign in <ArrowRight className="ml-1.5 h-4 w-4" /></Link></Button>
      </div>,
    );
  }

  return shell(
    <>
      <div className="mb-7 flex flex-col items-center space-y-2 text-center">
        <Logo href="/" size="lg" className="mb-1" />
        <h1 className="text-2xl font-bold tracking-tight">Choose a new password</h1>
        <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">Use a strong password you don&apos;t use anywhere else.</p>
      </div>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="rp-pass" className="text-xs font-semibold uppercase tracking-wide">New password</label>
          <div className="relative flex items-center">
            <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
            <Input id="rp-pass" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className="h-11 pl-10 pr-10 text-sm" disabled={loading} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rp-confirm" className="text-xs font-semibold uppercase tracking-wide">Confirm password</label>
          <div className="relative flex items-center">
            <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
            <Input id="rp-confirm" type={show ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" className="h-11 pl-10 pr-4 text-sm" disabled={loading} />
          </div>
        </div>

        <ul className="grid gap-1.5 rounded-xl bg-muted/40 p-3.5 sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c.label} className={cn("flex items-center gap-2 text-xs", c.ok ? "font-medium text-foreground" : "text-muted-foreground")}>
              <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", c.ok ? "border-emerald-500 bg-emerald-500 text-white" : "border-border bg-background")}>{c.ok && <Check className="h-2.5 w-2.5" />}</span>
              {c.label}
            </li>
          ))}
        </ul>

        <Button type="submit" className="h-11 w-full text-sm font-medium" disabled={loading || !valid}>
          {loading ? <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Updating…</span> : "Update password"}
        </Button>
      </form>

      <div className="mt-7 border-t border-border/60 pt-5 text-center">
        <Link href="/signin" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"><ArrowLeft className="h-4 w-4" />Back to sign in</Link>
      </div>
    </>,
  );
}
