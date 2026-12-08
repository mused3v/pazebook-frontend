import { NextRequest, NextResponse } from "next/server";

/**
 * Backend-for-frontend proxy: /api/platform/* → the platform backend.
 * The browser only ever talks to this route (see api-service/endpoint.ts);
 * the real backend base lives in PLATFORM_API_URL (server-only env) and
 * defaults to the live Railway deployment.
 */
const BACKEND =
  process.env.PLATFORM_API_URL || "https://pagey-backend-production.up.railway.app/api/platform";

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const target = `${BACKEND}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;
  const headers = new Headers();
  headers.set("content-type", "application/json");
  const auth = req.headers.get("authorization");
  const session = req.cookies.get("pz_session")?.value;
  if (auth) headers.set("authorization", auth);
  else if (session) headers.set("authorization", `Bearer ${session}`);
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();
  try {
    const res = await fetch(target, { method: req.method, headers, body, cache: "no-store" });
    const text = await res.text();
    const out = new NextResponse(text, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") || "application/json" },
    });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) out.headers.set("set-cookie", setCookie);
    return out;
  } catch {
    return NextResponse.json({ error: "Platform backend unreachable." }, { status: 502 });
  }
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
