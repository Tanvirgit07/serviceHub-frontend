"use client";

import React from "react";
import { Link2, Facebook, Twitter, Linkedin } from "lucide-react";
import { toast } from "sonner";

export default function ShareButtons({ title }: { title: string }) {
  const url = () => (typeof window !== "undefined" ? window.location.href : "");

  const open = (base: string) => window.open(base, "_blank", "noopener,noreferrer,width=600,height=500");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-foreground hover:text-background";

  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Copy link" onClick={copy} className={btn}><Link2 className="h-4 w-4" /></button>
      <button type="button" aria-label="Share on Facebook" className={btn}
        onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}><Facebook className="h-4 w-4" /></button>
      <button type="button" aria-label="Share on X" className={btn}
        onClick={() => open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url())}&text=${encodeURIComponent(title)}`)}><Twitter className="h-4 w-4" /></button>
      <button type="button" aria-label="Share on LinkedIn" className={btn}
        onClick={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url())}`)}><Linkedin className="h-4 w-4" /></button>
    </div>
  );
}
