import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { BLOG_POSTS, getPostBySlug, getRelatedPosts } from "@/data/blogData";
import { formatDate } from "@/data/customerData";
import BlogCard from "../../_components/BlogCard";

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  return { title: post ? `${post.title} - ServiceHub` : "Article - ServiceHub", description: post?.excerpt };
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getPostBySlug(params.slug);
  if (!post) notFound();
  const related = getRelatedPosts(post.slug, 3);

  return (
    <article className="bg-background">
      <PublicContainer className="py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" /> All articles
          </Link>
          <span className="mt-5 inline-block rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary">{post.category}</span>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">{post.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-primary" />{post.author}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-primary" />{formatDate(post.date)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary" />{post.readTime}</span>
          </div>

          <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl bg-muted shadow-md">
            <Image src={post.image} alt={post.title} fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
          </div>

          <p className="mt-8 text-lg font-medium leading-relaxed text-foreground">{post.excerpt}</p>
          <div className="mt-5 space-y-5 text-[15px] leading-relaxed text-muted-foreground">
            {post.body.map((para, i) => <p key={i}>{para}</p>)}
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-3xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center">
            <div>
              <p className="text-lg font-bold">Need a professional for this?</p>
              <p className="text-sm text-primary-foreground/85">Browse verified {post.category.toLowerCase()} experts near you.</p>
            </div>
            <Button asChild className="rounded-full bg-white px-6 text-primary hover:bg-white/90">
              <Link href={`/services?category=${encodeURIComponent(post.category)}`}>Book a service</Link>
            </Button>
          </div>
        </div>
      </PublicContainer>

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
