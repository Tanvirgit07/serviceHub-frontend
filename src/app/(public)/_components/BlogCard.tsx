import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, ArrowUpRight } from "lucide-react";
import type { BlogPost } from "@/data/blogData";
import { formatDate } from "@/data/customerData";

export default function BlogCard({ post }: { post: BlogPost }) {
  const href = `/blog/${post.slug}`;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-foreground/20 hover:shadow-xl">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-muted" aria-label={post.title}>
        <Image
          src={post.image}
          alt={post.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="absolute left-4 top-4 rounded-full bg-background/95 px-3 py-1 text-[11px] font-bold text-foreground shadow-sm backdrop-blur">
          {post.category}
        </span>
        <span className="absolute right-4 top-4 flex h-9 w-9 translate-y-1 items-center justify-center rounded-full bg-background/95 text-foreground opacity-0 shadow-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <time dateTime={post.date}>{formatDate(post.date, { day: "numeric", month: "short", year: "numeric" })}</time>
          <span aria-hidden="true">•</span>
          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{post.readTime}</span>
        </div>

        <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug tracking-tight text-foreground">
          <Link href={href} className="transition-colors group-hover:underline">{post.title}</Link>
        </h3>
        <p className="mt-2 mb-5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>

        <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
              {post.author.charAt(0)}
            </span>
            <span className="truncate text-xs font-semibold text-foreground">{post.author}</span>
          </div>
          <Link href={href} className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-foreground">
            Read
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
