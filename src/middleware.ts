import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Role-based route guard.
 *   /provider/*  → signed in AND role PROVIDER
 *   /account/*   → signed in (CUSTOMER or PROVIDER)
 *   /checkout/*  → signed in
 * Set DISABLE_ROUTE_GUARD=true in .env to browse the dummy-data screens without logging in.
 */
export async function middleware(req: NextRequest) {
  if (process.env.DISABLE_ROUTE_GUARD === "true") return NextResponse.next();

  const { pathname, search } = req.nextUrl;
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    cookieName: "next-auth.session-token-website",
  });

  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/signin";
    url.search = `?callbackUrl=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  const role = String(token.role || "").toUpperCase();

  if (pathname.startsWith("/provider") && role !== "PROVIDER") {
    const url = req.nextUrl.clone();
    url.pathname = role === "STAFF" ? "/staff" : "/account";
    url.search = "?notice=provider-only";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/staff") && role !== "STAFF") {
    const url = req.nextUrl.clone();
    url.pathname = role === "PROVIDER" ? "/provider/dashboard" : "/account";
    url.search = "?notice=staff-only";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/provider/:path*", "/staff/:path*", "/account/:path*", "/checkout/:path*"],
};
