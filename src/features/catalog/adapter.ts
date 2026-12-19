import type { Service } from "@/data/servicesData";
import type { CatalogDetail, CatalogItem } from "./api";

const PLACEHOLDER = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";

/** minutes → "45 mins" / "2 hours" / "1 hr 30 mins" */
export const formatMinutes = (m: number | null | undefined): string => {
  if (!m) return "Flexible";
  if (m < 60) return `${m} mins`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} hr ${r} mins` : `${h} ${h === 1 ? "hour" : "hours"}`;
};

/** API item card → the `Service` shape `ServiceCard` already renders. Nothing is invented: ratingCount 0 means "New". */
export const toService = (i: CatalogItem): Service => ({
  id: i.id,
  title: i.title,
  description: i.excerpt,
  category: i.category?.name ?? "Other",
  price: i.price,
  duration: formatMinutes(i.duration),
  rating: i.ratingAvg,
  reviewsCount: i.ratingCount,
  imageUrl: i.image ?? PLACEHOLDER,
  availability: i.availability,
  provider: { id: i.provider.id, name: i.provider.name, avatar: i.provider.logoUrl ?? undefined, rating: 0, jobsCompleted: 0, phone: "", email: "" },
  features: [], inclusions: [], exclusions: [],
  createdAt: i.createdAt,
  live: { ratingCount: i.ratingCount, city: i.provider.city, verified: i.provider.verified, isFeatured: i.isFeatured, ordersCount: i.ordersCount, hasDuration: !!i.duration },
});

export interface ServiceDetailView {
  service: Service;
  categorySlug: string | null;
  subCategory: string | null;
  html: string;
  images: string[];
  included: string[];
  excluded: string[];
  features: string[];
  provider: CatalogDetail["providerCard"];
  related: Service[];
}

export const toDetailView = (d: CatalogDetail): ServiceDetailView => {
  const text = (t: string) => d.highlights.filter((h) => h.type === t).map((h) => h.text);
  const images = [...d.images].sort((a, b) => a.sortOrder - b.sortOrder).map((x) => x.url);
  return {
    service: { ...toService(d), imageUrl: images[0] ?? d.image ?? PLACEHOLDER },
    categorySlug: d.category?.slug ?? null,
    subCategory: d.subCategory?.name ?? null,
    html: d.description,
    images: images.length ? images : d.image ? [d.image] : [],
    included: text("INCLUDED"), excluded: text("EXCLUDED"), features: text("FEATURE"),
    provider: d.providerCard,
    related: d.related.map(toService),
  };
};
