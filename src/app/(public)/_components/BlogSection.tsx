import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { getLatestPosts } from "@/data/blogData";
import BlogCard from "./BlogCard";

export default function BlogSection() {
  const posts = getLatestPosts(3);
  return (
    <section className="bg-background py-16 sm:py-24">
      <PublicContainer>
        <SectionHeading align="center" eyebrow="Our Blog" title="Insights, Tips, and the Latest in Home Care" description="Practical advice from our professionals to keep your home running smoothly." />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => <BlogCard key={p.id} post={p} />)}
        </div>
        <div className="mt-10 text-center">
          <Button asChild variant="outline" size="lg" className="rounded-full px-7">
            <Link href="/blog">View all articles <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      </PublicContainer>
    </section>
  );
}
