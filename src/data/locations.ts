/**
 * Locations used by the global search and the location picker.
 * Providers declare which areas they cover (PROVIDER_COVERAGE); a service is
 * "available in" an area when its provider covers it.
 */
import { PROVIDERS } from "./customerData";

export interface City {
  name: string;
  areas: string[];
}

export const CITIES: City[] = [
  {
    name: "Dhaka",
    areas: [
      "Banani", "Baridhara", "Badda", "Bashundhara", "Dhanmondi", "Farmgate", "Gulshan", "Jatrabari", "Khilgaon",
      "Lalmatia", "Malibagh", "Mirpur", "Mohakhali", "Mohammadpur", "Motijheel", "Rampura", "Shyamoli", "Tejgaon",
      "Uttara", "Wari",
    ],
  },
  { name: "Chattogram", areas: ["Agrabad", "GEC Circle", "Halishahar", "Khulshi", "Nasirabad", "Pahartali"] },
  { name: "Sylhet", areas: ["Zindabazar", "Amberkhana", "Upashahar", "Subid Bazar"] },
  { name: "Gazipur", areas: ["Tongi", "Joydebpur", "Konabari"] },
];

export const POPULAR_AREAS = ["Banani", "Gulshan", "Dhanmondi", "Uttara", "Mirpur", "Mohammadpur", "Bashundhara", "Badda"];

/** Dummy coverage: which Dhaka areas each provider can reach. */
export const PROVIDER_COVERAGE: Record<string, string[]> = {
  "pro-1": ["Banani", "Baridhara", "Gulshan", "Mohakhali", "Uttara", "Bashundhara", "Badda", "Tejgaon", "Farmgate"],
  "pro-2": ["Dhanmondi", "Mohammadpur", "Banani", "Mirpur", "Lalmatia", "Shyamoli", "Farmgate", "Gulshan"],
  "pro-3": ["Gulshan", "Banani", "Badda", "Bashundhara", "Baridhara", "Rampura", "Malibagh", "Mohakhali"],
  "pro-4": ["Mirpur", "Uttara", "Mohakhali", "Banani", "Mohammadpur", "Shyamoli", "Tejgaon"],
  "pro-5": ["Uttara", "Banani", "Gulshan", "Bashundhara", "Baridhara", "Dhanmondi", "Motijheel", "Wari"],
};

export const ALL_AREAS = CITIES.flatMap((c) => c.areas);
export const cityOfArea = (area: string) => CITIES.find((c) => c.areas.includes(area))?.name;

/** Areas covered by a provider (falls back to the provider's own list). */
export function coverageOf(providerId: string): string[] {
  return PROVIDER_COVERAGE[providerId] ?? PROVIDERS.find((p) => p.id === providerId)?.serviceAreas ?? ["Banani"];
}

/**
 * Selected tokens are area names or whole-city names ("Dhaka" = any Dhaka area).
 * Free text (from old links) is matched loosely against area names.
 */
export function providerMatchesLocation(providerId: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const cover = coverageOf(providerId).map((a) => a.toLowerCase());
  return tokens.some((t) => {
    const k = t.toLowerCase();
    if (CITIES.some((c) => c.name.toLowerCase() === k)) return cover.some((a) => cityOfArea(ALL_AREAS.find((x) => x.toLowerCase() === a) ?? "")?.toLowerCase() === k);
    return cover.some((a) => a === k || a.includes(k));
  });
}

/** Short label for a selection: "Banani", "Banani +2", "Anywhere". */
export function locationLabel(tokens: string[], empty = "Anywhere"): string {
  if (tokens.length === 0) return empty;
  if (tokens.length === 1) return tokens[0];
  return `${tokens[0]} +${tokens.length - 1}`;
}

export const parseLocationParam = (raw: string | null | undefined): string[] =>
  (raw ?? "").split(",").map((s) => s.trim()).filter((s) => s && s.toLowerCase() !== "any area");
