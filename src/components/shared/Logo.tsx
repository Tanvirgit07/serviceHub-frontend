import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * ServiceHub wordmark logo — text-only, no separate icon.
 *
 * Design:
 *  · "Service" — normal weight, foreground colour → readable anchor word
 *  · "Hub"     — extrabold, inside a primary-colour pill/badge
 *                The pill shape visually echoes a connector/hub node,
 *                so the logo itself communicates "service marketplace"
 *                without needing a separate icon.
 */

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  /** Force white "Service" text — for dark backgrounds (footer, sidebar dark) */
  inverted?: boolean;
  className?: string;
}

export default function Logo({
  href = "/",
  size = "md",
  inverted = false,
  className,
}: LogoProps) {
  const sizes = {
    sm: { base: "text-base",  pill: "text-xs  px-1.5 py-0.5 rounded"    },
    md: { base: "text-xl",    pill: "text-sm  px-2   py-0.5 rounded-md"  },
    lg: { base: "text-2xl",   pill: "text-base px-2.5 py-1  rounded-lg"  },
  };
  const { base, pill } = sizes[size];

  return (
    <Link
      href={href}
      aria-label="ServiceHub — home"
      className={cn(
        "inline-flex items-center gap-0 select-none group transition-opacity hover:opacity-90",
        className
      )}
    >
      <span
        className={cn(
          "font-semibold tracking-tight leading-none",
          base,
          inverted ? "text-white" : "text-foreground"
        )}
      >
        Service
      </span>

      <span
        className={cn(
          "ml-[3px] font-extrabold tracking-tight leading-none",
          "bg-primary text-primary-foreground",
          "group-hover:brightness-110 transition-all",
          base,
          pill
        )}
      >
        Hub
      </span>
    </Link>
  );
}
