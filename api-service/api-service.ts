import { Endpoints } from "./endpoint";
import { api, setSession, type SessionUser } from "./interceptor";

/**
 * Typed platform service — the only door components use to reach data.
 * Shapes mirror the platform backend (pagey-backend /api/platform).
 */

export interface PProduct {
  ID: string;
  Name: string;
  Price: number;
  OldPrice?: number;
  Size: string;
  Color: string;
  Stock: number;
}

export interface PPageConfig {
  welcome: string;
  tone: string;
  language: string;
  deliveryInside: number;
  deliveryOutside: number;
  hours: string;
  discountAllowed: boolean;
  bkashRule?: string;
  bkashNumber?: string;
  maxDiscountPct?: number;
  handoverPhone?: string;
  followUpHours?: number;
  stopWords?: string[];
  agentStatus?: "off" | "active" | "paused";
  agentCapabilities?: Record<string, boolean>;
  freeDeliveryAbove?: number;
  minOrder?: number;
  deliveryEtaInside?: string;
  deliveryEtaOutside?: string;
  advanceOutside?: number;
  returnPolicy?: string;
  negotiationStyle?: "fixed" | "flexible";
  replyLength?: "short" | "balanced" | "detailed";
  emojiUse?: boolean;
  upsell?: boolean;
  afterHoursMode?: "agent" | "collect" | "notice";
  afterHoursMessage?: string;
  followUpMessage?: string;
  followUpMax?: number;
  fallbackMode?: "knowledge-only" | "best-effort";
  reportTime?: string;
}

export interface PExample {
  Question: string;
  Answer: string;
  Topic?: string;
}

export interface PPage {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  connectState: string;
  status?: "pending" | "active" | "rejected";
  verified?: boolean;
  verifyCode?: string;
  sample?: boolean;
  ownerId?: string;
  pageUrl?: string;
  category?: string;
  config: PPageConfig;
  examples: PExample[];
  products: PProduct[];
  services: Record<string, boolean>;
}

export interface PUsage {
  pageId: string;
  events: number;
  taps: number;
  geminiCalls: number;
  orders: number;
  orderValueBDT: number;
}

export interface POrder {
  id: string;
  customer?: string;
  product?: string;
  qty?: number;
  total?: number;
  status?: string;
  time?: string;
  [key: string]: unknown;
}

/* ------------------------------- auth ------------------------------- */

export async function login(email: string, password: string): Promise<SessionUser> {
  const j = await api<{ token: string; user: SessionUser }>(Endpoints.login, {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setSession(j.token, j.user);
  return j.user;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api(Endpoints.changePassword, {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

/* ------------------------------- pages ------------------------------ */

export async function fetchPages(): Promise<PPage[]> {
  const j = await api<{ pages: PPage[] }>(Endpoints.pages);
  return j.pages || [];
}

export async function fetchPage(id: string): Promise<PPage> {
  const j = await api<{ page: PPage }>(Endpoints.page(id));
  return j.page;
}

export async function patchPageConfig(id: string, patch: Record<string, unknown>): Promise<PPage> {
  const j = await api<{ page: PPage }>(Endpoints.page(id), {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return j.page;
}

export async function fetchUsage(id: string): Promise<PUsage | null> {
  try {
    const j = await api<{ usage: PUsage }>(Endpoints.usage(id));
    return j.usage || null;
  } catch {
    return null;
  }
}

export async function fetchOrders(id: string): Promise<POrder[]> {
  try {
    const j = await api<{ orders: POrder[] }>(`${Endpoints.page(id)}/orders`);
    return j.orders || [];
  } catch {
    return [];
  }
}

/* ------------------------------ sandbox ----------------------------- */

export interface SandboxReply {
  replies?: string[];
  buttons?: string[];
  order?: POrder | null;
  [key: string]: unknown;
}

export async function sandboxChat(pageId: string, body: { text?: string; action?: string; productId?: string }): Promise<SandboxReply> {
  return api<SandboxReply>(Endpoints.sandboxChat, {
    method: "POST",
    body: JSON.stringify({ pageId, userId: "owner-sandbox", ...body }),
  });
}

/* ---------------------------- applications --------------------------- */

export interface ApplicationInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  pageName: string;
  pageUrl: string;
  category: string;
}

export async function applyForAgent(input: ApplicationInput): Promise<{ user: SessionUser; page: PPage }> {
  const j = await api<{ token: string; user: SessionUser; page: PPage }>(Endpoints.applications, {
    method: "POST",
    /* The platform API names the applicant ownerName and requires a phone. */
    body: JSON.stringify({
      ownerName: input.name,
      email: input.email,
      password: input.password,
      phone: input.phone,
      pageName: input.pageName,
      pageUrl: input.pageUrl,
      category: input.category,
    }),
  });
  if (j.token && j.user) setSession(j.token, j.user);
  return { user: j.user, page: j.page };
}

/* ------------------------------- admin ------------------------------- */

export async function fetchAdminOverview(): Promise<Record<string, unknown>> {
  return api<Record<string, unknown>>(Endpoints.adminOverview);
}

export async function fetchAdminPages(): Promise<PPage[]> {
  const j = await api<{ pages: PPage[] }>(Endpoints.adminPages);
  return j.pages || [];
}

export interface PApplication {
  id: string;
  name: string;
  email: string;
  pageName: string;
  pageUrl: string;
  category: string;
  status: string;
  pageId?: string;
  [key: string]: unknown;
}

export async function fetchAdminApplications(): Promise<PApplication[]> {
  const j = await api<{ applications: PApplication[] }>(Endpoints.adminApplications);
  return j.applications || [];
}

export async function decideApplication(id: string, decision: "approve" | "reject"): Promise<void> {
  await api(Endpoints.adminApplicationDecision(id, decision), { method: "POST" });
}

export async function verifyPageAdmin(id: string): Promise<void> {
  await api(Endpoints.adminVerifyPage(id), { method: "POST" });
}
