export interface PlatformInfo {
  name: string; supportEmail: string; currency: string; language: string; paymentMethods: string[]; requireProviderAccept?: boolean; paymentGateway?: string; paymentGateways?: string[];
  maintenance: { enabled: boolean; message: string };
}

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

/** Public endpoint — no token, so a plain fetch (works before anyone signs in, never triggers a refresh). */
export const platformApi = {
  async get(): Promise<PlatformInfo> {
    const res = await fetch(`${BASE_URL}/public/platform`);
    const json = (await res.json()) as { data?: PlatformInfo; message?: string };
    if (!res.ok || !json.data) throw new Error(json.message || "Could not load platform info");
    return json.data;
  },
};
