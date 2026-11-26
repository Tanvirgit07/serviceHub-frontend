import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  BookOpen,
  Lightbulb,
  ChevronRight,
  Wrench,
  ShieldCheck,
} from "lucide-react";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { BLOG_POSTS, getLatestPosts, getPostBySlug, getRelatedPosts } from "@/data/blogData";
import { formatDate } from "@/data/customerData";
import BlogCard from "../../_components/BlogCard";
import ReadingProgress from "./_components/ReadingProgress";
import ShareButtons from "./_components/ShareButtons";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  return { title: post ? `${post.title} - ServiceHub` : "Article - ServiceHub", description: post?.excerpt };
}

/** First sentence of a paragraph — used for the "Key takeaways" box. */
const firstSentence = (text: string) => {
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim();
};

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();

  const related = getRelatedPosts(post.slug, 3);
  const latest = getLatestPosts(4).filter((p) => p.slug !== post.slug).slice(0, 3);

  const sorted = [...BLOG_POSTS].sort((a, b) => b.date.localeCompare(a.date));
  const idx = sorted.findIndex((p) => p.slug === post.slug);
  const newer = idx > 0 ? sorted[idx - 1] : null;
  const older = idx < sorted.length - 1 ? sorted[idx + 1] : null;

  const words = [post.excerpt, ...post.body].join(" ").split(/\s+/).length;
  const takeaways = post.body.slice(1).map(firstSentence);

  return (
    <article className="bg-background">
      <ReadingProgress />

      {/* Header */}
      <header className="border-b border-border/60 bg-muted/30">
        <PublicContainer className="py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/blog" className="hover:text-foreground">Blog</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-foreground">{post.category}</span>
          </nav>

          <div className="mt-6 max-w-4xl">
            <span className="inline-block rounded-full border border-border bg-card px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-foreground">
              {post.category}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {post.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">{post.excerpt}</p>
          </div>

          {/* Meta row */}
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-sm font-bold text-background">
                {post.author.charAt(0)}
              </span>
              <div>
                <p className="text-sm font-bold leading-tight text-foreground">{post.author}</p>
                <p className="text-xs text-muted-foreground">Verified ServiceHub partner</p>
              </div>
            </div>
            <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" />
                <dt className="sr-only">Published</dt>
                <dd>{formatDate(post.date)}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                <dt className="sr-only">Read time</dt>
                <dd>{post.readTime}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                <dt className="sr-only">Length</dt>
                <dd>{words} words</dd>
              </div>
            </dl>
          </div>
        </PublicContainer>
      </header>

      <PublicContainer className="py-10 sm:py-14">
        {/* Hero image */}
        <div className="relative aspect-[16/9] overflow-hidden rounded-[2rem] bg-muted shadow-lg sm:aspect-[21/9]">
          <Image
            src={post.image}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1200px"
            className="object-cover"
          />
        </div>

        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
          {/* Article */}
          <div className="min-w-0">
            {/* Key takeaways */}
            {takeaways.length > 0 && (
              <aside className="rounded-3xl border border-border bg-muted/40 p-6 sm:p-7">
                <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-foreground">
                  <Lightbulb className="h-4 w-4" /> Key takeaways
                </p>
                <ul className="mt-4 space-y-3">
                  {takeaways.map((t, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-foreground">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                        {i + 1}
                      </span>
                      {t}
                    </li>
                  ))}
                </ul>
              </aside>
            )}

            {/* Body */}
            <div className="mt-8 space-y-6 text-base leading-[1.85] text-muted-foreground sm:text-[17px]">
              {post.body.map((para, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "text-lg font-medium leading-relaxed text-foreground first-letter:float-left first-letter:mr-3 first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground sm:text-xl"
                      : undefined
                  }
                >
                  {para}
                </p>
              ))}
            </div>

            {/* Share & category */}
            <div className="mt-10 flex flex-col gap-4 border-y border-border py-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-semibold text-foreground">Filed under</span>
                <Link href="/blog" className="rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold text-foreground hover:bg-muted">
                  {post.category}
                </Link>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-foreground">Share</span>
                <ShareButtons title={post.title} />
              </div>
            </div>

            {/* Author card */}
            <div className="mt-8 flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-foreground text-2xl font-bold text-background">
                {post.author.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Written by</p>
                <p className="mt-0.5 text-lg font-bold text-foreground">{post.author}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  A verified {post.category.toLowerCase()} partner on ServiceHub, sharing practical advice from real jobs.
                </p>
              </div>
              <Link
                href={`/services?category=${encodeURIComponent(post.category)}`}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-muted"
              >
                View services <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Prev / next */}
            <nav aria-label="More articles" className="mt-8 grid gap-4 sm:grid-cols-2">
              {newer ? (
                <Link href={`/blog/${newer.slug}`} className="group rounded-3xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                    <ArrowLeft className="h-3.5 w-3.5" /> Newer article
                  </span>
                  <span className="mt-2 line-clamp-2 block font-bold leading-snug text-foreground group-hover:underline">{newer.title}</span>
                </Link>
              ) : <div />}
              {older ? (
                <Link href={`/blog/${older.slug}`} className="group rounded-3xl border border-border bg-card p-5 text-right transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex items-center justify-end gap-1.5 text-xs font-semibold text-muted-foreground">
                    Older article <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                  <span className="mt-2 line-clamp-2 block font-bold leading-snug text-foreground group-hover:underline">{older.title}</span>
                </Link>
              ) : <div />}
            </nav>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            {/* Book CTA */}
            <div className="overflow-hidden rounded-3xl bg-foreground p-6 text-background">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-background/10">
                <Wrench className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold leading-snug">Need a professional for this?</h2>
              <p className="mt-2 text-sm text-background/70">
                Browse verified {post.category.toLowerCase()} experts and book a time that suits you.
              </p>
              <Link
                href={`/services?category=${encodeURIComponent(post.category)}`}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-background text-sm font-semibold text-foreground hover:opacity-90"
              >
                Book a service <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-background/70">
                <ShieldCheck className="h-3.5 w-3.5" /> Background-checked · 30-day guarantee
              </p>
            </div>

            {/* Article info */}
            <div className="rounded-3xl border border-border bg-card p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Article info</h2>
              <dl className="mt-4 divide-y divide-border text-sm">
                {[
                  ["Category", post.category],
                  ["Published", formatDate(post.date)],
                  ["Reading time", post.readTime],
                  ["Length", `${words} words`],
                  ["Author", post.author],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-semibold text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Latest */}
            {latest.length > 0 && (
              <div className="rounded-3xl border border-border bg-card p-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Latest articles</h2>
                <ul className="mt-4 space-y-4">
                  {latest.map((p) => (
                    <li key={p.id}>
                      <Link href={`/blog/${p.slug}`} className="group flex gap-3">
                        <span className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                          <Image src={p.image} alt="" fill sizes="80px" className="object-cover" />
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 block text-sm font-semibold leading-snug text-foreground group-hover:underline">{p.title}</span>
                          <span className="mt-1 block text-[11px] text-muted-foreground">{formatDate(p.date, { day: "numeric", month: "short" })} · {p.readTime}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </PublicContainer>

      {/* Related */}
      <section className="border-t border-border bg-muted/40 py-14 sm:py-20">
        <PublicContainer>
          <SectionHeading eyebrow="Keep reading" title="Related articles" />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => <BlogCard key={p.id} post={p} />)}
          </div>
        </PublicContainer>
      </section>
    </article>
  );
}
