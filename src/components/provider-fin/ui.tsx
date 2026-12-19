import React from "react";
import { cn } from "@/lib/utils";

/** Section card with a clean header bar (icon + title + description + optional action). */
export function FinPanel({
  icon: Icon,
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  icon?: React.ElementType;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-md border border-border/80 bg-card", className)}>
      <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {Icon && (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div>
            <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action}
      </div>
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

const TONES = {
  primary: "bg-muted text-foreground",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
} as const;
export type Tone = keyof typeof TONES;

/** Stat card: icon box, big number, label and optional hint / delta. */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  children,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ElementType;
  tone?: Tone;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-md border border-border/80 bg-card p-4 sm:p-5">
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-md", TONES[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-none tracking-tight text-foreground tabular-nums">{value}</p>
        <p className="mt-1.5 text-xs font-medium text-foreground/80 sm:text-sm">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </div>
  );
}

/** Filter / range pills with optional counts. */
export function FilterPills<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist">
      {items.map((t) => {
        const active = value === t.value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-foreground text-background"
                : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                  active ? "bg-background/20 text-background" : "bg-background text-muted-foreground",
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

const CHIP = {
  success: ["bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", "bg-emerald-500"],
  warning: ["bg-amber-500/10 text-amber-600 dark:text-amber-400", "bg-amber-500"],
  info: ["bg-blue-500/10 text-blue-600 dark:text-blue-400", "bg-blue-500"],
  danger: ["bg-rose-500/10 text-rose-600 dark:text-rose-400", "bg-rose-500"],
  neutral: ["bg-muted text-muted-foreground", "bg-muted-foreground"],
} as const;

/** Status chip with a dot. */
export function StatusChip({
  tone,
  children,
  dot = true,
}: {
  tone: keyof typeof CHIP;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-xs font-semibold", CHIP[tone][0])}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", CHIP[tone][1])} />}
      {children}
    </span>
  );
}
