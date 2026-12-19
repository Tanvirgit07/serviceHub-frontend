"use client";

import React, { useRef, useState } from "react";
import { ExternalLink, FileText, Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supportApi, type Attachment } from "@/features/support/api";

const MAX = 3;
const isImage = (a: Attachment) => /\.(png|jpe?g|webp|gif)(\?|$)/i.test(a.url) || /\.(png|jpe?g|webp|gif)$/i.test(a.name);

/** Picks files, uploads each one to ServiceHub storage straight away and reports the resulting `{url, name}` list. */
export function AttachmentPicker({
  value,
  onChange,
  disabled,
}: {
  value: Attachment[];
  onChange: (v: Attachment[]) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      let next = [...value];
      for (const f of Array.from(files)) {
        if (next.length >= MAX) {
          toast.error(`You can attach up to ${MAX} files`);
          break;
        }
        if (f.size > 5 * 1024 * 1024) {
          toast.error(`${f.name} is larger than 5 MB`);
          continue;
        }
        next = [...next, await supportApi.attach(f)];
      }
      onChange(next);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={ref}
        type="file"
        hidden
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf"
        onChange={(e) => pick(e.target.files)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-1.5 rounded-md text-xs font-medium"
          disabled={disabled || busy || value.length >= MAX}
          onClick={() => ref.current?.click()}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Paperclip className="h-3.5 w-3.5" />}
          Attach files
        </Button>
        <span className="text-[11px] text-muted-foreground">
          Up to {MAX} files (JPG, PNG, WEBP, PDF · max 5 MB)
        </span>
      </div>

      {value.length > 0 && (
        <div className="space-y-2 rounded-md border border-border/80 bg-muted/20 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Attachment preview ({value.length}/{MAX})
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {value.map((a) => (
              <div
                key={a.url}
                className="group relative flex flex-col overflow-hidden rounded-md border border-border/80 bg-background"
              >
                <button
                  type="button"
                  aria-label={`Remove ${a.name}`}
                  onClick={() => onChange(value.filter((x) => x.url !== a.url))}
                  className="absolute right-1.5 top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-md bg-background/90 text-muted-foreground shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                {isImage(a) ? (
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="block aspect-video w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.url} alt={a.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  </a>
                ) : (
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex aspect-video w-full flex-col items-center justify-center gap-1 bg-muted/50 text-muted-foreground hover:text-foreground"
                  >
                    <FileText className="h-6 w-6" />
                    <span className="text-[10px] font-semibold uppercase">PDF</span>
                  </a>
                )}
                <div className="flex items-center justify-between gap-1.5 border-t border-border/60 px-2.5 py-1.5">
                  <span className="truncate text-[11px] font-medium text-foreground" title={a.name}>
                    {a.name}
                  </span>
                  <a
                    href={a.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${a.name}`}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AttachmentLinks({ items }: { items: Attachment[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((a) => (
        <li key={a.url}>
          <a
            href={a.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
          >
            <Paperclip className="h-3 w-3" />
            {a.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
