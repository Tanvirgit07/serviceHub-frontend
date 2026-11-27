export interface PublicProvider {
  id: string; providerId: string; businessName: string; description: string; logoUrl: string | null; coverUrl: string | null;
  city: string | null; address: string; phone: string; category: { id: string; name: string; slug: string } | null;
  serviceAreas: string[]; isAcceptingOrders: boolean; experienceYears: number | null; employees: number | null;
  verified: true; verifiedAt: string | null; memberSince: string;
  hours: Record<string, { open: boolean; from: string; to: string }>;
  services: { id: string; title: string; price: number; availability: boolean }[];
}

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export class NotFoundError extends Error {}

/** Public endpoint (verified businesses only) — plain fetch, no token. 404 means "not verified or does not exist". */
export const publicProviderApi = {
  async get(id: string): Promise<PublicProvider> {
    const res = await fetch(`${BASE_URL}/providers/${encodeURIComponent(id)}`);
    const json = (await res.json().catch(() => null)) as { data?: PublicProvider; message?: string } | null;
    if (res.status === 404 || res.status === 400) throw new NotFoundError(json?.message || "Provider not found");
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not load this provider");
    return json.data;
  },
};
