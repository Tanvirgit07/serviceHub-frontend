import { CATEGORY_INFO, type CategoryInfo } from "@/data/customerData";
import { stripHtml } from "@/lib/richText";
import type { ApiCategory } from "./api";

const KNOWN_ICONS = new Set<string>(CATEGORY_INFO.map((c) => c.icon));
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";

/** API category → the shape every website component already uses (`CategoryInfo`). */
export const toCategoryInfo = (c: ApiCategory): CategoryInfo => ({
  slug: c.slug,
  name: c.name,
  description: stripHtml(c.description) || `Book trusted ${c.name.toLowerCase()} professionals.`,
  // The icon set is fixed (5 glyphs); new categories get a neutral one.
  icon: (KNOWN_ICONS.has(c.slug) ? c.slug : "cleaning") as CategoryInfo["icon"],
  image: c.image ?? CATEGORY_INFO.find((x) => x.slug === c.slug)?.image ?? FALLBACK_IMAGE,
  subcategories: c.subCategories.map((s) => s.name),
});
