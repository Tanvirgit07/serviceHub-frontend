"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Loader2, ArrowLeft, ArrowRight, Wrench, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }
    setLoading(true);
    // Dummy request — replace with the real reset-password API call
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 900);
  };

  return (
    <div className="flex w-full flex-col rounded-2xl border border-border/80 bg-card p-7 shadow-md sm:p-9">
      <div className="mb-7 flex flex-col items-center space-y-2 text-center">
        <Link href="/" className="mb-1 inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Wrench className="h-5 w-5" /></div>
          <span className="text-xl font-bold tracking-tight">Service<span className="font-extrabold text-primary">Hub</span></span>
        </Link>
        {sent ? (
          <>
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><MailCheck className="h-7 w-7" /></div>
            <h1 className="text-2xl font-bold tracking-tight">Check your email</h1>
            <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">If an account exists for <b className="text-foreground">{email}</b>, we’ve sent a link to reset your password. It expires in 30 minutes.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold tracking-tight">Forgot password?</h1>
            <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">Enter the email linked to your account and we’ll send you a reset link.</p>
          </>
        )}
      </div>

      {sent ? (
        <div className="space-y-3">
          <Button variant="outline" className="h-11 w-full" onClick={() => { setSent(false); toast.success("Reset link sent again"); }}>Resend email</Button>
          <Button asChild className="h-11 w-full"><Link href="/signin">Back to sign in</Link></Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="fp-email" className="text-xs font-semibold uppercase tracking-wide">Email Address</label>
            <div className="relative flex items-center">
              <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <Input id="fp-email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 pl-10 pr-4 text-sm" disabled={loading} />
            </div>
          </div>
          <Button type="submit" className="h-11 w-full text-sm font-medium" disabled={loading}>
            {loading ? <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />Sending…</span> : <span className="flex items-center gap-1.5">Send reset link<ArrowRight className="h-4 w-4" /></span>}
          </Button>
        </form>
      )}

      {!sent && (
        <div className="mt-7 border-t border-border/60 pt-5 text-center">
          <Link href="/signin" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline underline-offset-4"><ArrowLeft className="h-4 w-4" />Back to sign in</Link>
        </div>
      )}
    </div>
  );
}
