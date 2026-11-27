"use client";

import React, { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Camera, GripVertical, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { checkUpload } from "@/features/business/adapter";

export const MAX_PHOTOS = 8;

/** A photo in the form: already on the server (`serverId`) or a newly chosen file waiting to be uploaded. */
export interface PhotoItem { key: string; serverId?: string; url: string; file?: File }

let seq = 0;
export const newPhotoKey = () => `new-${Date.now()}-${seq++}`;

export default function PhotoManager({ items, onChange, disabled }: { items: PhotoItem[]; onChange: (items: PhotoItem[]) => void; disabled?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [over, setOver] = useState(false);

  const addFiles = (list: FileList | File[]) => {
    const files = Array.from(list);
    const room = MAX_PHOTOS - items.length;
    if (room <= 0) return toast.error(`You can add up to ${MAX_PHOTOS} photos. Remove one to add another.`);
    const ok: PhotoItem[] = [];
    for (const f of files) {
      const problem = checkUpload(f, "image");
      if (problem) { toast.error(`${f.name}: ${problem}`); continue; }
      if (ok.length >= room) { toast.error(`Only ${MAX_PHOTOS} photos fit. The rest were skipped.`); break; }
      ok.push({ key: newPhotoKey(), url: URL.createObjectURL(f), file: f });
    }
    if (ok.length) onChange([...items, ...ok]);
  };

  const remove = (i: number) => {
    const it = items[i];
    if (it?.file) URL.revokeObjectURL(it.url);
    onChange(items.filter((_, x) => x !== i));
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m!);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" disabled={disabled}
        onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />

      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((it, i) => (
            <li key={it.key} draggable={!disabled} onDragStart={() => setDragIndex(i)} onDragEnd={() => setDragIndex(null)}
              onDragOver={(e) => { if (dragIndex !== null) e.preventDefault(); }}
              onDrop={(e) => { if (dragIndex !== null) { e.preventDefault(); move(dragIndex, i); setDragIndex(null); } }}
              className={cn("group relative overflow-hidden rounded-2xl border border-border bg-muted/30", dragIndex === i && "opacity-40")}>
              <div className="relative aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" draggable={false} />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">Cover photo</span>}
                {it.file && <span className="absolute right-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">Not saved yet</span>}
                <GripVertical className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 text-white drop-shadow" aria-hidden />
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5">
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={disabled || i === 0} aria-label={`Move photo ${i + 1} earlier`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={disabled || i === items.length - 1} aria-label={`Move photo ${i + 1} later`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                </div>
                <button type="button" onClick={() => remove(i)} disabled={disabled} aria-label={`Remove photo ${i + 1}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {items.length < MAX_PHOTOS && (
        <button type="button" disabled={disabled} onClick={() => fileRef.current?.click()}
          onDragOver={(e) => { if (dragIndex === null) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { if (dragIndex === null) { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); } }}
          className={cn("flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/50 disabled:opacity-50",
            over ? "border-primary bg-primary/5" : "border-border bg-muted/30")}>
          <Camera className="h-7 w-7" />
          <span className="text-sm font-semibold">{items.length === 0 ? "Click or drop photos here" : "Add more photos"}</span>
          <span className="text-xs">JPG, PNG or WebP, up to 5 MB each. {items.length} of {MAX_PHOTOS} added.</span>
        </button>
      )}
      <p className="text-xs text-muted-foreground">The first photo is your cover photo. Drag photos, or use the arrows, to change the order.</p>
    </div>
  );
}
