import React from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Clock } from "lucide-react";
import type { BlogPost } from "@/data/blogData";
import { formatDate } from "@/data/customerData";

export default function BlogCard({ post }: { post: BlogPost }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-muted" aria-label={post.title}>
        <Image src={post.image} alt={post.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur">
          <CalendarDays className="h-3 w-3 text-primary" />{formatDate(post.date, { day: "numeric", month: "short", year: "numeric" })}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3 text-[11px] font-semibold">
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">{post.category}</span>
          <span className="inline-flex items-center gap-1 text-muted-foreground"><Clock className="h-3 w-3" />{post.readTime}</span>
        </div>
        <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-foreground">
          <Link href={`/blog/${post.slug}`} className="hover:text-primary">{post.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{post.excerpt}</p>
        <Link href={`/blog/${post.slug}`} className="mt-auto pt-4 text-xs font-bold text-primary">Read More →</Link>
      </div>
    </article>
  );
}
