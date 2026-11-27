"use client";

import React from "react";
import {
  Car, Droplets, Fan, Flame, Home, Laptop, PaintRoller, Scissors, Shield, Sparkles, Tag, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const SERVICE_TYPE_ICONS: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "wrench", label: "Repair", icon: Wrench },
  { key: "sparkles", label: "Cleaning", icon: Sparkles },
  { key: "fan", label: "AC / Cooling", icon: Fan },
  { key: "zap", label: "Electrical", icon: Zap },
  { key: "droplets", label: "Plumbing", icon: Droplets },
  { key: "paint-roller", label: "Painting", icon: PaintRoller },
  { key: "home", label: "Home", icon: Home },
  { key: "shield", label: "Security", icon: Shield },
  { key: "flame", label: "Appliance", icon: Flame },
  { key: "laptop", label: "Tech / IT", icon: Laptop },
  { key: "car", label: "Auto", icon: Car },
  { key: "scissors", label: "Grooming", icon: Scissors },
];

const ICON_MAP = Object.fromEntries(SERVICE_TYPE_ICONS.map((i) => [i.key, i.icon]));

export function ServiceTypeIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICON_MAP[name]) || Tag;
  return <Icon className={className} />;
}

export function ServiceTypeIconPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SERVICE_TYPE_ICONS.map((item) => {
        const Icon = item.icon;
        const active = value === item.key;
        return (
          <button
            key={item.key}
            type="button"
            title={item.label}
            aria-label={item.label}
            onClick={() => onChange(item.key)}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg border transition-colors",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
