"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, ArrowRight, Clock, SlidersHorizontal, FileSearch, Sparkles, Mail, CheckCircle2, Wrench } from "lucide-react";
import { toast } from "sonner";
import { PublicContainer } from "@/components/customer/PageHeader";
import { BLOG_CATEGORIES, BLOG_POSTS } from "@/data/blogData";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import BlogCard from "../_components/BlogCard";

type Category = (typeof BLOG_CATEGORIES)[number];
type Sort = "newest" | "oldest" | "quick";

const minutes = (readTime: string) => parseInt(readTime, 10) || 0;

export default function BlogIndex() {
  const [cat, setCat] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: BLOG_POSTS.length };
    BLOG_POSTS.forEach((p) => (c[p.category] = (c[p.category] ?? 0) + 1));
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = BLOG_POSTS.filter(
      (p) =>
        (cat === "All" || p.category === cat) &&
        (!q || [p.title, p.excerpt, p.author, p.category].some((f) => f.toLowerCase().includes(q)))
    );
    return [...list].sort((a, b) =>
      sort === "newest"
        ? b.date.localeCompare(a.date)
        : sort === "oldest"
          ? a.date.localeCompare(b.date)
          : minutes(a.readTime) - minutes(b.readTime)
    );
  }, [cat, query, sort]);

  const isFiltering = cat !== "All" || query.trim() !== "" || sort !== "newest";
  const showFeatured = !isFiltering && filtered.length > 1;
  const featured = showFeatured ? filtered[0] : null;
  const posts = showFeatured ? filtered.slice(1) : filtered;

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const subscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }
    setSubscribed(true);
    setEmail("");
    toast.success("You're subscribed! New tips will land in your inbox.");
  };

  const reset = () => {
    setCat("All");
    setQuery("");
    setSort("newest");
  };

  return (
    <div className="bg-background">
      {/* Hero + search */}
      <section className="relative overflow-hidden border-b border-border/60 bg-muted/30">
        <PublicContainer className="relative py-14 text-center sm:py-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" /> The ServiceHub Blog
          </span>
          <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
            Insights, tips & the latest in home care
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-muted-foreground sm:text-base">
            Practical advice from our verified professionals to keep your home running smoothly.
          </p>

          <div className="relative mx-auto mt-8 max-w-xl">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, topics or authors…"
              aria-label="Search articles"
              className="h-14 w-full rounded-full border border-border bg-card pl-14 pr-12 text-sm text-foreground shadow-sm outline-none transition focus:border-foreground/40 focus:ring-4 focus:ring-foreground/10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </PublicContainer>
      </section>

      <PublicContainer className="py-10 sm:py-14">
        {/* Filter bar */}
        <div className="sticky top-[72px] z-30 -mx-4 bg-background/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0" role="tablist" aria-label="Filter articles by category">
              {BLOG_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={cat === c}
                  onClick={() => setCat(c)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all",
                    cat === c
                      ? "border-foreground bg-foreground text-background shadow-md"
                      : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {c}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] leading-none",
                      cat === c ? "bg-white/20" : "bg-muted"
                    )}
                  >
                    {counts[c] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4" />
              <span>Sort by</span>
              <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
                <SelectTrigger aria-label="Sort articles" className="h-10 w-[160px] rounded-full bg-card px-4 text-xs font-semibold">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="quick">Quickest read</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Result summary */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground" aria-live="polite">
          <p>
            Showing <span className="font-bold text-foreground">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "article" : "articles"}
            {cat !== "All" && <> in <span className="font-semibold text-foreground">{cat}</span></>}
            {query.trim() && <> for “<span className="font-semibold text-foreground">{query.trim()}</span>”</>}
          </p>
          {isFiltering && (
            <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-xs font-bold text-foreground hover:underline">
              <X className="h-3.5 w-3.5" /> Clear all filters
            </button>
          )}
        </div>

        {/* Featured post */}
        {featured && (
          <Link
            href={`/blog/${featured.slug}`}
            className="group relative mt-6 block overflow-hidden rounded-[2rem] border border-border/70 shadow-md transition-shadow hover:shadow-2xl"
          >
            <div className="relative aspect-[16/10] sm:aspect-[21/9]">
              <Image
                src={featured.image}
                alt={featured.title}
                fill
                priority
                sizes="(max-width: 1280px) 100vw, 1200px"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-10">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="rounded-full bg-white px-3 py-1 text-black">Featured · {featured.category}</span>
                  <span className="text-white/80">{formatDate(featured.date, { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span className="inline-flex items-center gap-1 text-white/80"><Clock className="h-3.5 w-3.5" />{featured.readTime}</span>
                </div>
                <h2 className="mt-3 max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{featured.title}</h2>
                <p className="mt-2 hidden max-w-2xl text-sm text-white/80 sm:block">{featured.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold">
                  Read article <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Grid */}
        {posts.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <BlogCard key={p.id} post={p} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {filtered.length === 0 && (
          <div className="mx-auto mt-12 flex max-w-md flex-col items-center rounded-3xl border border-dashed border-border bg-muted/30 px-6 py-14 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-foreground">
              <FileSearch className="h-8 w-8" />
            </div>
            <h3 className="mt-5 text-lg font-bold text-foreground">No articles found</h3>
            <p className="mt-1.5 text-sm text-muted-foreground">
              We couldn’t find anything matching your search. Try a different keyword or category.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background shadow-sm hover:opacity-90"
            >
              Reset filters
            </button>
          </div>
        )}
      </PublicContainer>

      {/* Newsletter */}
      <section className="border-t border-border/60 bg-muted/30 py-14 sm:py-20">
        <PublicContainer>
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-card text-foreground shadow-sm ring-1 ring-border">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Get home-care tips in your inbox</h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              One short email a month with maintenance checklists, seasonal advice and exclusive offers. No spam.
            </p>
            {subscribed ? (
              <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-card px-5 py-3 text-sm font-semibold text-foreground ring-1 ring-border">
                <CheckCircle2 className="h-4 w-4" /> Thanks for subscribing!
              </p>
            ) : (
              <form onSubmit={subscribe} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address"
                  className="h-12 flex-1 rounded-full border border-border bg-card px-5 text-sm text-foreground outline-none focus:border-foreground/40 focus:ring-4 focus:ring-foreground/10"
                />
                <button type="submit" className="h-12 rounded-full bg-foreground px-7 text-sm font-semibold text-background hover:opacity-90">
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </PublicContainer>
      </section>

      {/* Need a pro CTA */}
      <section className="py-14 sm:py-20">
        <PublicContainer>
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl">
            <Image src="/hero-home-repair.jpg" alt="" fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-black/70" />
            <div className="relative flex flex-col items-start gap-6 px-6 py-12 text-white sm:px-12 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/80">
                  <Wrench className="h-4 w-4" /> Need a professional?
                </span>
                <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">Read the tips. Let a verified pro do the work.</h2>
                <p className="mt-3 text-sm text-white/85 sm:text-base">
                  Book trusted cleaning, plumbing, electrical, painting and appliance experts in a few clicks.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/services" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-black hover:bg-white/90">
                  Browse Services <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/contact" className="inline-flex h-12 items-center rounded-full border-2 border-white px-7 text-sm font-semibold text-white hover:bg-white hover:text-black">
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </PublicContainer>
      </section>
    </div>
  );
}
