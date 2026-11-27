"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  PlusCircle,
  Loader2,
  Upload,
  Link2,
  ImageIcon,
  ImageOff,
  X,
  Camera,
  Check,
  Circle,
  Clock,
  Star,
  ShieldCheck,
  FileText,
  ListChecks,
  DollarSign,
  LayoutList,
  Eye,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import RichTextEditor from "@/components/shared/RichTextEditor";
import { fileToDataUrl } from "@/lib/image";
import { isRichTextEmpty, stripHtml } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { CATEGORIES, createStoredService } from "@/data/servicesData";
import { useProviderCategories } from "@/features/categories/hooks";
import { USE_BACKEND_CATEGORIES } from "@/lib/flags";

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";

const labelCls = "text-sm font-semibold text-foreground";
const inputCls = "h-12 rounded-xl text-sm";

export function Section({ n, icon: Icon, title, description, children }: {
  n: number; icon: React.ElementType; title: string; description: string; children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
      <div className="flex items-start gap-4 border-b border-border/60 bg-muted/30 px-6 py-5 sm:px-8">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Step {n}</p>
          <h2 className="text-lg font-bold tracking-tight text-foreground">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="space-y-6 p-6 sm:p-8">{children}</div>
    </section>
  );
}

/** Add-one-at-a-time list: type, press Enter or click +, remove with ✕. */
export function ListInput({ id, label, placeholder, items, onChange, tone, icon: ItemIcon }: {
  id: string; label: string; placeholder: string; items: string[]; onChange: (items: string[]) => void;
  tone: "success" | "muted" | "primary"; icon: React.ElementType;
}) {
  const [value, setValue] = useState("");

  const add = () => {
    const v = value.trim();
    if (!v) return;
    if (items.some((i) => i.toLowerCase() === v.toLowerCase())) return toast.error("Already added");
    onChange([...items, v]);
    setValue("");
  };

  const chip = {
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    muted: "bg-muted text-muted-foreground",
    primary: "bg-primary/10 text-primary",
  }[tone];

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">{label}</label>
      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          className="h-12 rounded-xl text-sm"
        />
        <Button type="button" onClick={add} aria-label={`Add to ${label}`} className="h-12 w-12 shrink-0 rounded-xl p-0">
          <Plus className="h-5 w-5" />
        </Button>
      </div>
      {items.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((t) => (
            <li key={t} className={cn("inline-flex items-center gap-1.5 rounded-full py-1.5 pl-3 pr-1.5 text-sm font-medium", chip)}>
              <ItemIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{t}</span>
              <button type="button" onClick={() => onChange(items.filter((x) => x !== t))} aria-label={`Remove ${t}`}
                className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10">
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">Nothing added yet. Type an item and press Enter or the + button.</p>
      )}
    </div>
  );
}

export default function CreateService() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Appliances");

  // Live mode: the dropdown lists the real categories the provider has switched on (Categories page).
  const myCategories = useProviderCategories();
  const categoryOptions = useMemo(
    () => (USE_BACKEND_CATEGORIES ? (myCategories.data ?? []).filter((c) => c.enabled).map((c) => c.name) : CATEGORIES.filter((c) => c !== "All")),
    [myCategories.data],
  );
  useEffect(() => {
    if (USE_BACKEND_CATEGORIES && categoryOptions.length > 0 && !categoryOptions.includes(category)) setCategory(categoryOptions[0]!);
  }, [categoryOptions, category]);
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("60 mins");

  const [imageMode, setImageMode] = useState<"upload" | "url">("upload");
  const [uploadedImage, setUploadedImage] = useState("");
  const [imageUrl, setImageUrl] = useState(DEFAULT_IMAGE);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  const [description, setDescription] = useState("");
  const [inclusions, setInclusions] = useState<string[]>(["Full inspection", "Standard labor", "Post-service testing"]);
  const [exclusions, setExclusions] = useState<string[]>(["Spare parts replacement"]);
  const [features, setFeatures] = useState<string[]>(["Verified Technician", "30-Day Warranty", "Guaranteed Quality"]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeImage = imageMode === "upload" ? uploadedImage : imageUrl.trim();
  const imageOk = !!activeImage && !(imageMode === "url" && imageFailed);
  const plainDescription = stripHtml(description);

  const checklist = useMemo(
    () => [
      { label: "Service title", ok: title.trim().length > 2 },
      { label: "Price", ok: Number(price) > 0 },
      { label: "Duration", ok: duration.trim().length > 0 },
      { label: "Cover photo", ok: imageOk },
      { label: "Description", ok: !isRichTextEmpty(description) },
    ],
    [title, price, duration, imageOk, description]
  );
  const done = checklist.filter((c) => c.ok).length;
  const pct = Math.round((done / checklist.length) * 100);

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file (JPG, PNG or WebP).");
    if (file.size > 8 * 1024 * 1024) return toast.error("Image is too large. Please choose one under 8 MB.");
    setImageBusy(true);
    try {
      setUploadedImage(await fileToDataUrl(file, 1600));
      setImageFailed(false);
    } catch {
      toast.error("Could not read that image. Try another file.");
    } finally {
      setImageBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !price || isRichTextEmpty(description)) {
      toast.error("Please fill in all required fields.");
      return;
    }
    if (!imageOk) {
      toast.error("Please add a valid cover photo.");
      return;
    }

    setIsSubmitting(true);
    try {
      const newService = createStoredService({
        title: title.trim(),
        category,
        price: Number(price),
        duration: duration.trim(),
        imageUrl: activeImage,
        description: description.trim(),
        availability: true,
        provider: {
          id: "pro-current",
          name: "My Business Services",
          avatar: "https://i.pravatar.cc/150?img=11",
          rating: 5.0,
          jobsCompleted: 1,
          phone: "+880 1234-567890",
          email: "provider@servicehub.com",
        },
        features,
        inclusions,
        exclusions,
      });

      toast.success(`Service "${newService.title}" created successfully!`);
      router.push("/provider/p_services");
    } catch {
      toast.error("Failed to create service. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const PublishButton = ({ className }: { className?: string }) => (
    <Button type="submit" form="service-form" disabled={isSubmitting} className={cn("h-12 gap-2 rounded-xl px-6 text-sm font-semibold", className)}>
      {isSubmitting ? (<><Loader2 className="h-4 w-4 animate-spin" />Publishing...</>) : (<><PlusCircle className="h-4 w-4" />Publish Service</>)}
    </Button>
  );

  return (
    <div className="p-6">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 h-8 gap-1.5 text-xs text-muted-foreground">
              <Link href="/provider/p_services"><ArrowLeft className="h-3.5 w-3.5" />Back to Services</Link>
            </Button>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Create a New Service</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Add your details, rates and photos to start receiving customer bookings.
            </p>
          </div>

          <div className="w-full overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs sm:w-[400px]">
            <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/30 px-5 py-3.5 text-sm font-semibold text-foreground">
              <span className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-primary" />Listing progress</span>
              <span className="font-bold text-primary">{pct}%</span>
            </div>
            <div className="p-5">
              <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{done} of {checklist.length} required steps done</p>
            </div>
          </div>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          {/* Form */}
          <form id="service-form" onSubmit={handleSubmit} className="min-w-0 space-y-6">
            {/* 1. Basics */}
            <Section n={1} icon={LayoutList} title="Basic information" description="What you offer and where it belongs.">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <label htmlFor="svc-title" className={labelCls}>Service title *</label>
                  <Input id="svc-title" type="text" placeholder="e.g. AC Master Servicing & Gas Refill" value={title} onChange={(e) => setTitle(e.target.value)} required className={inputCls} />
                </div>
                <div className="space-y-2">
                  <label className={labelCls}>Category *</label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger aria-label="Category" className={cn(inputCls, "px-4")}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((cat) => (<SelectItem key={cat} value={cat}>{cat}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  {USE_BACKEND_CATEGORIES && !myCategories.isLoading && (
                    <p className="text-xs text-muted-foreground">
                      {categoryOptions.length === 0
                        ? <>You have no categories switched on. <Link href="/provider/p_categories" className="font-semibold text-primary hover:underline">Open Categories</Link> to turn one on.</>
                        : <>Missing a category? <Link href="/provider/p_categories" className="font-semibold text-primary hover:underline">Manage or request one</Link>.</>}
                    </p>
                  )}
                </div>
              </div>
            </Section>

            {/* 2. Pricing */}
            <Section n={2} icon={DollarSign} title="Pricing & duration" description="Set a clear rate so customers know what to expect.">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="svc-price" className={labelCls}>Price (USD) *</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">$</span>
                    <Input id="svc-price" type="number" min="1" step="1" placeholder="45" value={price} onChange={(e) => setPrice(e.target.value)} required className={cn(inputCls, "pl-9")} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label htmlFor="svc-duration" className={labelCls}>Estimated duration *</label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="svc-duration" type="text" placeholder="e.g. 60-90 mins" value={duration} onChange={(e) => setDuration(e.target.value)} required className={cn(inputCls, "pl-11")} />
                  </div>
                </div>
              </div>
            </Section>

            {/* 3. Cover photo */}
            <Section n={3} icon={ImageIcon} title="Cover photo" description="A bright, clear photo gets more clicks.">
              <div className="inline-flex items-center rounded-xl border border-border/70 bg-muted/30 p-1">
                {([["upload", "Upload image", Upload], ["url", "Image URL", Link2]] as const).map(([id, label, Icon]) => (
                  <button key={id} type="button" onClick={() => { setImageMode(id); setImageFailed(false); }}
                    className={cn("inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all", imageMode === id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}>
                    <Icon className="h-4 w-4" />{label}
                  </button>
                ))}
              </div>

              {imageMode === "upload" ? (
                <div className="space-y-3">
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickFile} />
                  <div className="relative aspect-[16/7] w-full overflow-hidden rounded-2xl border-2 border-dashed border-border bg-muted/30 transition-colors hover:border-primary/50">
                    {uploadedImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={uploadedImage} alt="Cover preview" className="h-full w-full object-cover" />
                    ) : null}
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={imageBusy}
                      className={cn("absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground transition-opacity", uploadedImage ? "bg-black/45 text-white opacity-0 hover:opacity-100" : "hover:bg-muted/50")}>
                      {imageBusy ? <Loader2 className="h-7 w-7 animate-spin" /> : <Camera className="h-7 w-7" />}
                      <span className="text-sm font-semibold">{uploadedImage ? "Replace image" : "Click to choose an image"}</span>
                      <span className="text-xs opacity-80">JPG, PNG or WebP · up to 8 MB</span>
                    </button>
                  </div>
                  {uploadedImage && (
                    <Button type="button" variant="ghost" onClick={() => setUploadedImage("")} className="h-9 gap-1.5 rounded-xl text-sm text-destructive hover:bg-destructive/10 hover:text-destructive">
                      <X className="h-4 w-4" />Remove image
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Input type="url" placeholder="https://images.unsplash.com/..." value={imageUrl} onChange={(e) => { setImageUrl(e.target.value); setImageFailed(false); }} aria-label="Cover photo URL" className={inputCls} />
                  <div className="relative aspect-[16/7] w-full overflow-hidden rounded-2xl border border-border bg-muted/40">
                    {imageOk ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={activeImage} alt="Cover preview" onError={() => setImageFailed(true)} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-muted-foreground">
                        {imageFailed ? <ImageOff className="h-7 w-7" /> : <ImageIcon className="h-7 w-7" />}
                        <span className="text-sm font-medium">{imageFailed ? "Image could not be loaded" : "Image preview"}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Section>

            {/* 4. Description */}
            <Section n={4} icon={FileText} title="Detailed description" description="Explain the steps you perform and the value for the customer.">
              <div className="space-y-2">
                <label className={labelCls}>Description *</label>
                <RichTextEditor value={description} onChange={setDescription} placeholder="Describe what this service entails, steps performed, and value for the customer..." />
                <p className="text-xs text-muted-foreground">Use headings, bold text and lists to make it easy to scan.</p>
              </div>
            </Section>

            {/* 5. Details */}
            <Section n={5} icon={ListChecks} title="What's covered" description="Add items one by one — they appear as tags on your listing.">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                <ListInput id="svc-inc" label="Included" placeholder="e.g. Jet chemical cleaning" items={inclusions} onChange={setInclusions} tone="success" icon={Check} />
                <ListInput id="svc-exc" label="Not included" placeholder="e.g. Spare parts cost" items={exclusions} onChange={setExclusions} tone="muted" icon={X} />
              </div>
              <ListInput id="svc-feat" label="Key features & guarantees" placeholder="e.g. 30-day warranty" items={features} onChange={setFeatures} tone="primary" icon={ShieldCheck} />
            </Section>

            {/* Mobile actions */}
            <div className="flex items-center justify-end gap-3 xl:hidden">
              <Button asChild variant="outline" className="h-12 rounded-xl px-6"><Link href="/provider/p_services">Cancel</Link></Button>
              <PublishButton />
            </div>
          </form>

          {/* Live preview */}
          <aside className="space-y-5 xl:sticky xl:top-24">
            <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
              <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-5 py-3.5 text-sm font-semibold text-foreground">
                <Eye className="h-4 w-4 text-primary" />Live marketplace preview
              </div>
              <div className="p-4">
                <div className="overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm">
                  <div className="relative aspect-[16/10] bg-muted">
                    {imageOk ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={activeImage} alt="" onError={() => setImageFailed(true)} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /></div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-background/95 px-3 py-1 text-[11px] font-bold text-foreground shadow-sm backdrop-blur">{category}</span>
                  </div>
                  <div className="space-y-2.5 p-4">
                    <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground">{title.trim() || "Your service title"}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />5.0 · New</span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{duration.trim() || "—"}</span>
                    </div>
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {plainDescription || "Your description will appear here as customers browse the marketplace…"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {features.slice(0, 3).map((f) => (<span key={f} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"><ShieldCheck className="h-3 w-3" />{f}</span>))}
                    </div>
                    <div className="flex items-center justify-between border-t border-border/60 pt-3">
                      <div>
                        <p className="text-[11px] text-muted-foreground">Starting at</p>
                        <p className="text-xl font-extrabold tracking-tight text-foreground">${Number(price) > 0 ? Number(price).toFixed(2) : "0.00"}</p>
                      </div>
                      <span className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">Book now</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-2xs">
              <p className="text-sm font-bold text-foreground">Publishing checklist</p>
              <ul className="mt-3 space-y-2.5">
                {checklist.map((c) => (
                  <li key={c.label} className={cn("flex items-center gap-2.5 text-sm", c.ok ? "text-foreground" : "text-muted-foreground")}>
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-emerald-500 text-white" : "border border-border")}>
                      {c.ok ? <Check className="h-3 w-3" /> : <Circle className="h-2 w-2" />}
                    </span>
                    {c.label}
                  </li>
                ))}
              </ul>
              <div className="mt-5 hidden gap-3 xl:flex">
                <Button asChild variant="outline" className="h-12 flex-1 rounded-xl"><Link href="/provider/p_services">Cancel</Link></Button>
                <PublishButton className="flex-1 px-4" />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
