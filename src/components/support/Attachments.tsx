"use client";

import React, { useRef, useState } from "react";
import { Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supportApi, type Attachment } from "@/features/support/api";

const MAX = 3;

/** Picks files, uploads each one to ServiceHub storage straight away and reports the resulting `{url, name}` list. */
export function AttachmentPicker({ value, onChange, disabled }: { value: Attachment[]; onChange: (v: Attachment[]) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      let next = [...value];
      for (const f of Array.from(files)) {
        if (next.length >= MAX) { toast.error(`You can attach up to ${MAX} files`); break; }
        if (f.size > 5 * 1024 * 1024) { toast.error(`${f.name} is larger than 5 MB`); continue; }
        next = [...next, await supportApi.attach(f)];
      }
      onChange(next);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); if (ref.current) ref.current.value = ""; }
  };
  return (
    <div className="space-y-2">
      <input ref={ref} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => pick(e.target.files)} />
      <Button type="button" variant="outline" size="sm" className="gap-1.5 rounded-xl" disabled={disabled || busy || value.length >= MAX} onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}Attach files
      </Button>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((a) => (
            <li key={a.url} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-3 pr-1.5 text-xs">
              <span className="max-w-[160px] truncate">{a.name}</span>
              <button type="button" aria-label={`Remove ${a.name}`} onClick={() => onChange(value.filter((x) => x.url !== a.url))} className="rounded-full p-0.5 hover:bg-muted"><X className="h-3 w-3" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AttachmentLinks({ items }: { items: Attachment[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((a) => (
        <li key={a.url}><a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium hover:bg-muted"><Paperclip className="h-3 w-3" />{a.name}</a></li>
      ))}
    </ul>
  );
}
