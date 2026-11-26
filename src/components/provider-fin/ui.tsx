import React from "react";
import { cn } from "@/lib/utils";

/** Section card with a tinted header bar (icon + title + description + optional action). */
export function FinPanel({ icon: Icon, title, description, action, children, className, bodyClassName }: {
  icon?: React.ElementType; title: string; description?: string; action?: React.ReactNode;
  children: React.ReactNode; className?: string; bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs", className)}>
      <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3.5">
          {Icon && <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>}
          <div>
            <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className={cn("p-5 sm:p-6", bodyClassName)}>{children}</div>
    </section>
  );
}

const TONES = {
  primary: "bg-primary/10 text-primary",
  emerald: "bg-emerald-500/10 text-emerald-600",
  amber: "bg-amber-500/10 text-amber-600",
  blue: "bg-blue-500/10 text-blue-600",
  rose: "bg-rose-500/10 text-rose-600",
} as const;
export type Tone = keyof typeof TONES;

/** Stat card: icon box, big number, label and optional hint / delta. */
export function StatTile({ label, value, hint, icon: Icon, tone = "primary", children }: {
  label: string; value: React.ReactNode; hint?: string; icon: React.ElementType; tone?: Tone; children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", TONES[tone])}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="text-2xl font-extrabold leading-none tracking-tight text-foreground">{value}</p>
        <p className="mt-1.5 text-sm font-medium text-foreground/80">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </div>
  );
}

/** Filter / range pills with optional counts. */
export function FilterPills<T extends string>({ items, value, onChange }: {
  items: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist">
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
            value === t.value ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
          {t.label}
          {t.count !== undefined && <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", value === t.value ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

const CHIP = {
  success: ["bg-emerald-500/10 text-emerald-600", "bg-emerald-500"],
  warning: ["bg-amber-500/10 text-amber-600", "bg-amber-500"],
  info: ["bg-blue-500/10 text-blue-600", "bg-blue-500"],
  danger: ["bg-rose-500/10 text-rose-600", "bg-rose-500"],
  neutral: ["bg-muted text-muted-foreground", "bg-muted-foreground"],
} as const;

/** Rounded status chip with a dot. */
export function StatusChip({ tone, children, dot = true }: { tone: keyof typeof CHIP; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", CHIP[tone][0])}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", CHIP[tone][1])} />}{children}
    </span>
  );
}
