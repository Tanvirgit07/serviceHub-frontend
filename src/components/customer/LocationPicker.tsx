"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Crosshair, MapPin, Search, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getStoredServices } from "@/data/servicesData";
import {
  CITIES,
  POPULAR_AREAS,
  coverageOf,
  locationLabel,
  providerMatchesLocation,
} from "@/data/locations";

interface PickerProps {
  value: string[];
  onChange: (next: string[]) => void;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

/**
 * Location modal: search, "use my location", popular areas, and every city/area
 * with live service counts. Multi-select; "All of <city>" selects the whole city.
 */
export function LocationModal({ value, onChange, open, onOpenChange }: PickerProps) {
  const [draft, setDraft] = useState<string[]>(value);
  const [q, setQ] = useState("");
  const [detecting, setDetecting] = useState(false);

  // start every opening from the applied selection
  useEffect(() => {
    if (open) {
      setDraft(value);
      setQ("");
    }
  }, [open, value]);

  const services = useMemo(() => (open ? getStoredServices() : []), [open]);
  const countFor = (area: string) => services.filter((s) => coverageOf(s.provider.id).includes(area)).length;
  const countForCity = (city: string) => services.filter((s) => providerMatchesLocation(s.provider.id, [city])).length;

  const isCityOn = (city: string) => draft.includes(city);
  const isAreaOn = (area: string) => draft.includes(area);

  const toggleArea = (area: string, city: string) =>
    setDraft((d) => (d.includes(area) ? d.filter((x) => x !== area) : [...d.filter((x) => x !== city), area]));

  const toggleCity = (city: string, areas: string[]) =>
    setDraft((d) => (d.includes(city) ? d.filter((x) => x !== city) : [...d.filter((x) => !areas.includes(x)), city]));

  const detect = () => {
    if (!("geolocation" in navigator)) {
      toast.error("Your browser does not support location detection.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setDetecting(false);
        // Demo: a real build would reverse-geocode the coordinates to the nearest area.
        setDraft(["Banani"]);
        toast.success("Location detected (demo): Banani, Dhaka");
      },
      () => {
        setDetecting(false);
        toast.error("Location permission denied. Please pick an area below.");
      },
      { timeout: 8000 }
    );
  };

  const needle = q.trim().toLowerCase();
  const groups = CITIES.map((c) => ({
    ...c,
    areas: needle ? c.areas.filter((a) => a.toLowerCase().includes(needle) || c.name.toLowerCase().includes(needle)) : c.areas,
  })).filter((c) => c.areas.length > 0);

  const apply = () => {
    onChange(draft);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0 sm:rounded-2xl">
        <DialogHeader className="space-y-1 border-b border-border px-5 pb-4 pt-5 text-left sm:px-6">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <MapPin className="h-4 w-4" />
            </span>
            Choose your area
          </DialogTitle>
          <DialogDescription>Pick one or more areas to see professionals who can reach you.</DialogDescription>

          {/* search */}
          <div className="relative pt-2">
            <Search className="absolute left-3.5 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search area or city…"
              aria-label="Search area or city"
              className="h-11 w-full rounded-xl border border-input bg-muted/40 pl-10 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50 focus:bg-background focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {/* current location */}
          <button
            type="button"
            onClick={detect}
            disabled={detecting}
            className="flex w-full items-center gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-left transition-colors hover:bg-primary/10 disabled:opacity-60"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Crosshair className={cn("h-4 w-4", detecting && "animate-spin")} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">{detecting ? "Detecting…" : "Use my current location"}</span>
              <span className="block text-xs text-muted-foreground">We only use it to find nearby professionals.</span>
            </span>
          </button>

          {/* popular */}
          {!needle && (
            <div className="mt-5">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Popular areas</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_AREAS.map((a) => {
                  const on = isAreaOn(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleArea(a, "Dhaka")}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/50 hover:text-primary"
                      )}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* all areas by city */}
          <div className="mt-6 space-y-6">
            {groups.map((c) => (
              <section key={c.name}>
                <div className="mb-3 flex items-center justify-between gap-3 border-b border-border pb-2">
                  <h3 className="text-sm font-bold">{c.name}</h3>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Checkbox checked={isCityOn(c.name)} onCheckedChange={() => toggleCity(c.name, CITIES.find((x) => x.name === c.name)!.areas)} aria-label={`All of ${c.name}`} />
                    All of {c.name}
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold">{countForCity(c.name)}</span>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                  {c.areas.map((a) => {
                    const n = countFor(a);
                    return (
                      <label
                        key={a}
                        className={cn(
                          "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-muted",
                          isAreaOn(a) && "bg-primary/5 font-semibold text-primary",
                          n === 0 && "text-muted-foreground"
                        )}
                      >
                        <Checkbox checked={isAreaOn(a)} onCheckedChange={() => toggleArea(a, c.name)} aria-label={a} />
                        <span className="min-w-0 flex-1 truncate">{a}</span>
                        <span className="text-[11px] font-medium text-muted-foreground">{n}</span>
                      </label>
                    );
                  })}
                </div>
              </section>
            ))}
            {groups.length === 0 && (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No area matches “{q}”. We are expanding fast — try a nearby area.
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <div className="flex flex-col gap-3 border-t border-border bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-h-[28px] flex-wrap items-center gap-1.5">
            {draft.length === 0 ? (
              <span className="text-xs text-muted-foreground">No area selected — showing everywhere.</span>
            ) : (
              draft.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDraft((d) => d.filter((x) => x !== t))}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/20"
                >
                  {t}
                  <X className="h-3 w-3" />
                </button>
              ))
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDraft([])} disabled={draft.length === 0}>
              Clear
            </Button>
            <Button onClick={apply} className="min-w-[140px]">
              {draft.length ? `Apply (${draft.length})` : "Show everywhere"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Button that looks like a field and opens the location modal. */
export function LocationField({
  value,
  onChange,
  variant = "field",
  className,
  placeholder = "Anywhere",
}: {
  value: string[];
  onChange: (next: string[]) => void;
  variant?: "field" | "filter";
  className?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const label = locationLabel(value, placeholder);
  const filled = value.length > 0;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Location: ${label}. Click to change`}
        className={cn(
          "group flex items-center gap-2 text-left transition-colors",
          variant === "field"
            ? "h-12 w-full rounded-lg px-3 text-sm hover:bg-muted/60"
            : "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-sm hover:border-primary/50",
          className
        )}
      >
        <MapPin className={cn("h-4 w-4 shrink-0", filled ? "text-primary" : "text-muted-foreground")} />
        <span className={cn("min-w-0 flex-1 truncate", filled ? "font-semibold text-foreground" : "text-muted-foreground")}>{label}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-y-0.5" />
      </button>
      <LocationModal value={value} onChange={onChange} open={open} onOpenChange={setOpen} />
    </>
  );
}
