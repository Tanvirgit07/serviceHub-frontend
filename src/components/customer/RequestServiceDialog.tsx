"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ExternalLink, Loader2, LogIn, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/data/customerData";
import { useCatalogCards } from "@/features/catalog/hooks";
import { useCreateServiceRequest } from "@/features/service-requests/hooks";

export function RequestServiceDialog({
  open,
  onOpenChange,
  defaultTitle = "",
  defaultCategory = "",
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultTitle?: string;
  defaultCategory?: string;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const createReq = useCreateServiceRequest();

  const [title, setTitle] = useState(defaultTitle);
  const [debouncedTitle, setDebouncedTitle] = useState(defaultTitle);
  const [categoryName, setCategoryName] = useState(defaultCategory || "Other");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTitle(title.trim()), 300);
    return () => clearTimeout(t);
  }, [title]);

  const matching = useCatalogCards({ search: debouncedTitle.length >= 2 ? debouncedTitle : undefined, limit: 3 });
  const suggestions = debouncedTitle.length >= 2 ? (matching.data ?? []) : [];
  const [area, setArea] = useState("");
  const [budget, setBudget] = useState("");
  const [urgency, setUrgency] = useState<"FLEXIBLE" | "THIS_WEEK" | "URGENT">("FLEXIBLE");
  const [description, setDescription] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const isCustomer = session?.user?.role === "CUSTOMER";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return setErr("Enter a clear service title (at least 3 characters).");
    if (area.trim().length < 2) return setErr("Enter your area or city (e.g. Banani, Dhaka).");
    if (description.trim().length < 10) return setErr("Describe what you need in at least 10 characters.");
    const parsedBudget = budget.trim() ? Number(budget) : undefined;
    if (parsedBudget !== undefined && (!Number.isFinite(parsedBudget) || parsedBudget <= 0)) {
      return setErr("Budget must be greater than 0.");
    }
    setErr(null);
    createReq.mutate(
      {
        title: title.trim(),
        categoryName: categoryName.trim() || undefined,
        area: area.trim(),
        budget: parsedBudget,
        urgency,
        description: description.trim(),
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          setTitle("");
          setDescription("");
          setBudget("");
          router.push("/account/requests");
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !createReq.isPending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Request a Service
          </DialogTitle>
          <DialogDescription>
            Can&apos;t find what you need? Post your requirement and verified providers will send you offers.
          </DialogDescription>
        </DialogHeader>

        {status !== "authenticated" ? (
          <div className="space-y-4 py-4 text-center">
            <p className="text-sm text-muted-foreground">
              Please sign in with your customer account to post a custom service request. Your phone and email stay private until you accept an offer.
            </p>
            <Button asChild className="gap-2 rounded-xl">
              <Link href="/signin?callbackUrl=/services">
                <LogIn className="h-4 w-4" />
                Sign in to Post Request
              </Link>
            </Button>
          </div>
        ) : !isCustomer ? (
          <div className="py-4 text-center text-sm text-muted-foreground">
            Only customer accounts can post service requests.
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="req-title">What service do you need?</Label>
              <Input
                id="req-title"
                value={title}
                onChange={(e) => { setTitle(e.target.value); setErr(null); }}
                placeholder="e.g. Solar panel cleaning on rooftop"
                maxLength={120}
              />
              {suggestions.length > 0 && (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-2.5 text-xs">
                  <p className="mb-1.5 font-semibold text-foreground">Matching services already available — book directly:</p>
                  <div className="space-y-1">
                    {suggestions.map((s) => (
                      <Link
                        key={s.id}
                        href={`/services/${s.id}`}
                        onClick={() => onOpenChange(false)}
                        className="flex items-center justify-between rounded-lg bg-background/80 px-2.5 py-1.5 transition-colors hover:bg-background"
                      >
                        <span className="truncate font-medium text-foreground">{s.title}</span>
                        <span className="ml-2 inline-flex shrink-0 items-center gap-1 font-bold text-primary">
                          {formatCurrency(s.price)} <ExternalLink className="h-3 w-3" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="req-area">Area / Location</Label>
                <Input
                  id="req-area"
                  value={area}
                  onChange={(e) => { setArea(e.target.value); setErr(null); }}
                  placeholder="e.g. Gulshan, Dhaka"
                  maxLength={100}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Urgency</Label>
                <Select value={urgency} onValueChange={(v) => setUrgency(v as typeof urgency)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FLEXIBLE">Flexible</SelectItem>
                    <SelectItem value="THIS_WEEK">This week</SelectItem>
                    <SelectItem value="URGENT">Urgent (within 48h)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="req-cat">Category (optional)</Label>
                <Input
                  id="req-cat"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="e.g. Cleaning, Electrical, Other"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="req-budget">Estimated budget (USD, optional)</Label>
                <Input
                  id="req-budget"
                  type="number"
                  min={1}
                  step="any"
                  value={budget}
                  onChange={(e) => { setBudget(e.target.value); setErr(null); }}
                  placeholder="e.g. 40"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="req-desc">Details</Label>
              <Textarea
                id="req-desc"
                rows={3}
                value={description}
                onChange={(e) => { setDescription(e.target.value); setErr(null); }}
                placeholder="Describe the size of the work, any special requirements, or preferred time..."
                maxLength={2000}
              />
            </div>

            {err && <p className="text-xs font-medium text-destructive">{err}</p>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={createReq.isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={createReq.isPending}>
                {createReq.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Post Request
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
