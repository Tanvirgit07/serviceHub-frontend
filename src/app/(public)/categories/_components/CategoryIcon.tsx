import { Wrench, Sparkles, Droplets, Zap, PaintRoller } from "lucide-react";
import type { CategoryIconKey } from "@/data/customerData";

export const CATEGORY_ICONS: Record<CategoryIconKey, React.ElementType> = {
  appliances: Wrench,
  cleaning: Sparkles,
  plumbing: Droplets,
  electrical: Zap,
  painting: PaintRoller,
};
