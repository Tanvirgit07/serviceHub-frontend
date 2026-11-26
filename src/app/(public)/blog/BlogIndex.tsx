"use client";

import React, { useState } from "react";
import { PublicContainer } from "@/components/customer/PageHeader";
import { BLOG_CATEGORIES, BLOG_POSTS } from "@/data/blogData";
import { cn } from "@/lib/utils";
import BlogCard from "../_components/BlogCard";

export default function BlogIndex() {
  const [cat, setCat] = useState<(typeof BLOG_CATEGORIES)[number]>("All");
  const posts = cat === "All" ? BLOG_POSTS : BLOG_POSTS.filter((p) => p.category === cat);

  return (
    <div className="bg-background">
      <section className="border-b border-border bg-muted/40 py-14 sm:py-20">
        <PublicContainer>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">Our Blog</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Insights, Tips, and the Latest in Home Care</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">Practical advice from our professionals to keep your home running smoothly.</p>
        </PublicContainer>
      </section>

      <PublicContainer className="py-12 sm:py-16">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter articles">
          {BLOG_CATEGORIES.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={cn("rounded-full px-4 py-1.5 text-xs font-semibold transition-colors", cat === c ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground")}>
              {c}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => <BlogCard key={p.id} post={p} />)}
        </div>
        {posts.length === 0 && <p className="mt-10 text-center text-sm text-muted-foreground">No articles in this category yet.</p>}
      </PublicContainer>
    </div>
  );
}
