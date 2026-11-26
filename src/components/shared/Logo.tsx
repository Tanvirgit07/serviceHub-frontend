import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * ServiceHub logo (image).
 *
 * Two transparent variants live in /public:
 *  · logo.png        — dark "service" text, for light backgrounds
 *  · logo-white.png  — white "service" text, for dark backgrounds (footer, dark sidebar)
 * Both are 900×248, so the width is derived from the height below.
 */

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  /** Use the white-text variant — for dark backgrounds (footer, sidebar dark) */
  inverted?: boolean;
  className?: string;
}

const HEIGHTS = { sm: 28, md: 40, lg: 52 } as const;
const RATIO = 900 / 248;

export default function Logo({
  href = "/",
  size = "md",
  inverted = false,
  className,
}: LogoProps) {
  const height = HEIGHTS[size];
  const width = Math.round(height * RATIO);

  return (
    <Link
      href={href}
      aria-label="ServiceHub — home"
      className={cn(
        "inline-flex items-center select-none transition-opacity hover:opacity-90",
        className
      )}
    >
      <Image
        src={inverted ? "/logo-white.png" : "/logo.png"}
        alt="ServiceHub"
        width={width}
        height={height}
        priority
        style={{ height, width: "auto" }}
      />
    </Link>
  );
}
