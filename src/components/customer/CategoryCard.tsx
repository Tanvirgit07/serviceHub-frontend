import Link from "next/link";
import Image from "next/image";
import { isOptimizable } from "@/lib/image";

export interface CategoryCardProps {
  title: string;
  meta: string;
  image: string;
  href: string;
  priority?: boolean;
}

/** Shared category card used across the landing page and /categories explorer. */
export function CategoryCard({ title, meta, image, href, priority = false }: CategoryCardProps) {
  return (
    <Link
      href={href}
      className="group relative block h-40 overflow-hidden rounded-xl border border-border/70 bg-muted transition-[border-color,box-shadow] duration-300 hover:border-primary/60 hover:shadow-[0_12px_28px_-10px_rgba(227,11,23,0.28)]"
    >
      <Image
        src={image}
        alt={title}
        fill
        priority={priority}
        unoptimized={!isOptimizable(image)}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
        className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-3.5">
        <h3 className="truncate text-[15px] font-extrabold tracking-tight text-white drop-shadow">
          {title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] font-semibold text-white/85">
          {meta}
        </p>
      </div>
    </Link>
  );
}

export function CategoryCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-card">
      <div className="h-40 animate-pulse bg-muted" />
    </div>
  );
}
