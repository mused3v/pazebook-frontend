import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/* Subdomain routing (owner's domain architecture, settled 2026-12-03).
   This project is the PRODUCT. The names attached to it:

     app.gomostha.com                  → this whole project, exactly
                                         as-is (its landing page at
                                         the root, the owner app,
                                         apply, pricing, shops)
     <page>.gomostha.com               → that Page owner's public
                                         shop (e.g. taagdoom.…)

   gomostha.com + www belong to a SEPARATE landing-page project
   (the agency site, built later) — they are never attached here,
   and requests for them never reach this code.

   Every other host — the vercel.app address, localhost — passes
   through untouched, so this file changes nothing until the DNS
   records exist. Shop hosts never rewrite /api (the BFF must reach
   the backend) or static files. Reserved names (app included) can
   never become a shop: they fall through to the normal site. */

const ROOT = "gomostha.com";

const RESERVED = new Set([
  "www", "app", "mail", "api", "admin", "support", "help", "blog",
  "status", "cdn", "static", "assets", "login", "owner", "dashboard",
  "shop", "new", "go", "m", "mobile", "dev", "test", "staging",
  "beta", "smtp", "imap", "pop", "ftp", "ns1", "ns2", "webmail",
  "billing", "pay", "docs", "about", "home", "info", "contact",
]);

export function proxy(request: NextRequest) {
  /* The visitor's address comes from the Host header (Vercel sets
     x-forwarded-host to the original name) — nextUrl is built from
     the internal URL and cannot be trusted for this. */
  const rawHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const host = rawHost.split(":")[0].toLowerCase();
  if (!host.endsWith(`.${ROOT}`)) return NextResponse.next();

  const sub = host.slice(0, -(ROOT.length + 1));
  if (!sub || sub.includes(".")) return NextResponse.next();

  const { pathname } = request.nextUrl;

  /* Reserved names — app above all — serve this project untouched.
     app.gomostha.com IS the product's home, landing page and all. */
  if (RESERVED.has(sub)) return NextResponse.next();

  /* <page>.gomostha.com — a shop host. The shop is one page; every
     page path shows it, while data calls and files pass through. */
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) {
    return NextResponse.next();
  }
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${sub}/shop`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
