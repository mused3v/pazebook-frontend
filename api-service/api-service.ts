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
  Photo?: string;
  WholesalePrice?: number;
  MOQ?: number;
  WholesaleNote?: string;
  /** This product's own shop card background (preset key); absent = shop-wide. */
  CardBg?: string;
  /** Owner-set star rating (0–5) shown on the shop card when set. */
  Rating?: number;
  /** Short per-product offer label shown as a tag on the card photo. */
  OfferTag?: string;
  /** The product's own delivery note, when the owner wrote one. */
  DeliveryInfo?: string;
  /** Optional owner-written description (AI-suggestible in the form). */
  Description?: string;
  /** Dynamic variant groups (owner-defined per product). When present
   *  they replace the Size/Colour pickers on the shop. */
  Variants?: { name: string; options: string[] }[];
  /** Shop category this product belongs to (owner-created list). */
  Category?: string;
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
  wholesaleEnabled?: boolean;
  wholesalePayment?: string;
  wholesaleAdvancePct?: number;
  wholesaleDeliveryTime?: string;
  wholesaleTerms?: string;
  /* Config v3 — industry-standard setup variables (2026-12-01) */
  replyMode?: "always" | "after-hours" | "first-reply";
  holidays?: string[];
  guardrailTopics?: string[];
  businessAddress?: string;
  businessPhone?: string;
  website?: string;
  /* Shop theme (2026-12-03) — the public shop's look, owner's choice */
  shopTagline?: string;
  shopCover?: string;
  shopAccent?: "navy" | "emerald" | "rose" | "amber" | "violet";
  shopHeroStyle?: "cover" | "clean";
  shopCardStyle?: "soft" | "sharp" | "minimal" | "bazaar";
  shopPhotoShape?: "portrait" | "square";
  shopType?: "general" | "fashion" | "grocery" | "beauty" | "plants" | "craft" | "gadgets";
  /* Shop extras (2026-12-03) — hero slider photos, offer tags, card colours */
  shopHeroImages?: string[];
  shopOffers?: string[];
  shopCardBg?: string;
  shopOfferTag?: string;
  shopReviewsEnabled?: boolean;
  shopTemplate?: "classic" | "boutique";
  shopFontPair?: "fraunces" | "playfair" | "modern";
  shopPrimary?: string;
  shopDark?: string;
  shopHeroEyebrow?: string;
  shopHeroTitle?: string;
  shopHeroText?: string;
  shopAnnouncement?: string;
  shopBannerEyebrow?: string;
  shopBannerTitle?: string;
  shopBannerText?: string;
  shopSections?: string[];
  shopReviewsCount?: number;
  shopCategories?: string[];
}

export interface PExample {
  Question: string;
  Answer: string;
  Topic?: string;
}

export interface PSubscription {
  plan: string;
  expiresAt: string | null;
  active: boolean;
  daysLeft: number;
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
  courierConnected?: boolean;
  fbConnected?: boolean;
  /* Live Facebook connection truth (owner rule, 2026-12-07): the
     server verifies the Page token against Facebook itself on
     login — fbConnected is true only when Facebook confirmed it.
     'disconnected' = Facebook rejected the token; the agent is
     auto-paused until the owner reconnects. */
  fbConnection?: { state: "connected" | "disconnected" | "unknown" | "not-connected"; checkedAt: string | null };
  subscription?: PSubscription;
  reviews?: PWebsiteReview[];
  picture?: string | null;
  enquiries?: PEnquiry[];
  subscribers?: string[];
}

export interface PUsage {
  pageId: string;
  events: number;
  taps: number;
  geminiCalls: number;
  orders: number;
  orderValueBDT: number;
}

export interface POrderEvent {
  ts: string;
  kind: "created" | "status" | "note";
  text: string;
}

export interface POrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
  color?: string;
}

export interface POrder {
  orderId: string;
  pageId: string;
  date: string;
  name: string;
  phone: string;
  address: string;
  productId: string;
  size: string;
  color: string;
  qty: number;
  total: number;
  status: string;
  events?: POrderEvent[];
  source?: "agent" | "manual" | "shop" | "pos";
  items?: POrderItem[];
  itemsTaken?: { productId: string; taken: number }[];
  discount?: number;
  paymentMethod?: "cash" | "bkash" | "due";
  deliveryCharge?: number;
  paid?: boolean;
  flag?: string;
  shipment?: {
    provider: string;
    consignmentId?: string;
    trackingCode?: string;
    status?: string;
    bookedAt: string;
  };
}

export interface PActivityItem {
  ts: string;
  kind: string;
  text: string;
  orderId?: string;
}

export const ORDER_STATUSES = ["Unconfirmed", "Confirmed", "Shipped", "Delivered", "Cancelled", "Returned"];

export interface PService {
  id: string;
  name: string;
  blurb: string;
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

export async function forgotPassword(email: string): Promise<void> {
  await api(Endpoints.forgotPassword, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await api(Endpoints.resetPassword, {
    method: "POST",
    body: JSON.stringify({ token, newPassword }),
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
  const j = await api<{ page: PPage }>(Endpoints.pageConfig(id), {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return j.page;
}

/** Paste-a-price-list: the backend reads the owner's pasted text into
 *  DRAFT products (nothing saved until the owner reviews + Save). */
export async function parseProductsText(id: string, text: string): Promise<{ drafts: PProduct[]; skipped: string[] }> {
  return api<{ drafts: PProduct[]; skipped: string[] }>(`/pages/${id}/products/parse`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export interface PStockMove {
  id: string; pageId: string; productId: string; productName: string;
  delta: number; after: number; reason: "sale" | "restore" | "adjust" | "set";
  note?: string; orderId?: string; ts: string;
}

/** Adjust one product's stock (Products tab): delta (+5/−1) or setTo. */
export async function adjustStock(id: string, productId: string, body: { delta?: number; setTo?: number; note?: string }): Promise<PProduct> {
  const j = await api<{ product: PProduct }>(`/pages/${id}/products/${encodeURIComponent(productId)}/adjust`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return j.product;
}

export interface PPosInput {
  items: { productId: string; qty: number }[];
  name?: string;
  phone?: string;
  address?: string;
  discount?: number;
  deliveryCharge?: number;
  paymentMethod: "cash" | "bkash" | "due";
  note?: string;
}

/** POS sale (Phase B): the server prices the basket from the catalogue
 *  and takes stock. Returns the created order (invoice-ready). */
export async function createPosSale(id: string, input: PPosInput): Promise<POrder> {
  const j = await api<{ order: POrder }>(`/pages/${id}/pos`, {
    method: "POST",
    body: JSON.stringify(input),
  });
  return j.order;
}

export interface PCustomer {
  phone: string;
  name: string;
  orders: number;
  spent: number;
  cancelled: number;
  firstOrderAt: string;
  lastOrderAt: string;
  topProducts: string[];
  recent: { orderId: string; date: string; total: number; status: string; label: string }[];
  flag?: string;
}

/** Customers (Phase C): buyers aggregated from the Page's orders. */
export async function fetchCustomers(id: string): Promise<PCustomer[]> {
  try {
    const j = await api<{ customers: PCustomer[] }>(`/pages/${id}/customers`);
    return j.customers;
  } catch {
    return [];
  }
}

/** The stock-movement log for a Page, newest first. */
export async function fetchStockMoves(id: string): Promise<PStockMove[]> {
  try {
    const j = await api<{ moves: PStockMove[] }>(`/pages/${id}/stock-moves`);
    return j.moves;
  } catch {
    return [];
  }
}

/** Owner chat (Phase 1): ask the gomostha about orders/sales/stock, or
 *  pull product drafts from the Page's own Facebook posts. Answers are
 *  computed from real store data on the backend — never invented. */
export async function ownerChat(id: string, text: string): Promise<{ replies: { text: string }[]; drafts?: PProduct[] }> {
  return api<{ replies: { text: string }[]; drafts?: PProduct[] }>(`/pages/${id}/owner-chat`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function fetchUsage(id: string): Promise<PUsage | null> {
  try {
    /* The usage endpoint returns the summary object itself, unwrapped. */
    return await api<PUsage>(Endpoints.usage(id));
  } catch {
    return null;
  }
}

export async function fetchOrders(id: string): Promise<POrder[]> {
  try {
    const j = await api<{ orders: POrder[] }>(Endpoints.orders(id));
    return j.orders || [];
  } catch {
    return [];
  }
}

export interface ManualOrderInput {
  name: string;
  phone: string;
  address: string;
  productId: string;
  size?: string;
  color?: string;
  qty: number;
  area: "inside" | "outside";
  deliveryCharge?: number;
  paid: boolean;
  note?: string;
}

export async function createManualOrder(id: string, input: ManualOrderInput): Promise<POrder> {
  const j = await api<{ order: POrder }>(Endpoints.orders(id), {
    method: "POST",
    body: JSON.stringify(input),
  });
  return j.order;
}

export async function updateOrderStatus(id: string, orderId: string, status: string): Promise<POrder> {
  const j = await api<{ order: POrder }>(Endpoints.order(id, orderId), {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return j.order;
}

export async function addOrderNote(id: string, orderId: string, text: string): Promise<POrder> {
  const j = await api<{ order: POrder }>(Endpoints.orderNotes(id, orderId), {
    method: "POST",
    body: JSON.stringify({ text }),
  });
  return j.order;
}

export async function saveCourier(id: string, apiKey: string, secretKey: string): Promise<void> {
  await api(Endpoints.courier(id), { method: "POST", body: JSON.stringify({ apiKey, secretKey }) });
}

export async function disconnectCourier(id: string): Promise<void> {
  await api(Endpoints.courier(id), { method: "DELETE" });
}

export async function bookCourier(id: string, orderId: string): Promise<POrder> {
  const j = await api<{ order: POrder }>(Endpoints.bookCourier(id, orderId), { method: "POST" });
  return j.order;
}

export async function trackOrder(id: string, orderId: string): Promise<POrder> {
  const j = await api<{ order: POrder }>(Endpoints.track(id, orderId));
  return j.order;
}

/* ---------------- Public shop ---------------- */

export interface PWebsiteReview {
  id: string; name: string; role: string; rating: number; text: string; createdAt: string;
}

export interface PShopReview extends PWebsiteReview {
  source: "website" | "facebook"; picture: string;
}

export interface PShopInfo {
  closed?: boolean;
  slug: string;
  name: string;
  picture?: string | null;
  template?: string;
  fontPair?: string;
  primary?: string;
  dark?: string;
  heroEyebrow?: string;
  heroTitle?: string;
  heroText?: string;
  announcement?: string;
  bannerEyebrow?: string;
  bannerTitle?: string;
  bannerText?: string;
  sections?: string[];
  businessPhone?: string;
  businessAddress?: string;
  description: string;
  pageUrl: string;
  deliveryInside: number;
  deliveryOutside: number;
  deliveryEtaInside: string;
  deliveryEtaOutside: string;
  freeDeliveryAbove: number;
  wholesaleEnabled: boolean;
  tagline?: string;
  cover?: string;
  accent?: string;
  heroStyle?: string;
  cardStyle?: string;
  photoShape?: string;
  type?: string;
  heroImages?: string[];
  offers?: string[];
  cardBg?: string;
  returnPolicy?: string;
  offerTag?: string;
  reviewsEnabled?: boolean;
  reviewsCount?: number;
  categories?: string[];
}

export interface PWholesaleTerms {
  payment: string;
  advancePct: number;
  deliveryTime: string;
  terms: string;
}

export interface PMarketingDraft {
  id: string; kind: "comment";
  commentId: string; commenterName: string; commentText: string;
  draftText: string; angle: string;
  status: "pending" | "sent" | "rejected";
  createdAt: string;
}

export async function fetchMarketingDrafts(pageId: string): Promise<PMarketingDraft[]> {
  const res = await api<{ drafts: PMarketingDraft[] }>(Endpoints.marketingDrafts(pageId));
  return res.drafts || [];
}

export async function approveMarketingDraft(pageId: string, draftId: string): Promise<PMarketingDraft[]> {
  const res = await api<{ drafts: PMarketingDraft[] }>(Endpoints.marketingDraftApprove(pageId, draftId), { method: "POST" });
  return res.drafts || [];
}

export async function rejectMarketingDraft(pageId: string, draftId: string): Promise<PMarketingDraft[]> {
  const res = await api<{ drafts: PMarketingDraft[] }>(Endpoints.marketingDraftReject(pageId, draftId), { method: "POST" });
  return res.drafts || [];
}

export async function fetchMarketingAdvice(pageId: string): Promise<string> {
  const res = await api<{ advice: string }>(Endpoints.marketingAdvice(pageId));
  return res.advice || "";
}

export interface PEnquiry {
  id: string; name: string; phone: string;
  need: "custom-design" | "domain" | "hosting" | "everything";
  message: string; createdAt: string;
}

export async function submitEnquiry(pageId: string, body: { name: string; phone: string; need: string; message: string }): Promise<PEnquiry[]> {
  const res = await api<{ enquiries: PEnquiry[] }>(Endpoints.enquiries(pageId), { method: "POST", body: JSON.stringify(body) });
  return res.enquiries || [];
}

export async function fetchShopReviews(slug: string): Promise<PShopReview[]> {
  const res = await api<{ reviews: PShopReview[] }>(Endpoints.shopReviews(slug));
  return res.reviews || [];
}

/** One-click AI description for the Add/Edit product form. The
 *  backend drafts from the product's real facts only; the owner
 *  edits before anything is saved. */
export async function suggestProductDescription(
  pageId: string,
  facts: { name: string; category?: string; price?: number; oldPrice?: number; size?: string; color?: string },
): Promise<{ description: string; ai: boolean }> {
  return api<{ description: string; ai: boolean }>(Endpoints.suggestDescription(pageId), { method: "POST", body: JSON.stringify(facts) });
}

export async function subscribeShop(slug: string, email: string): Promise<void> {
  await api(Endpoints.shopSubscribe(slug), { method: "POST", body: JSON.stringify({ email }) });
}

export async function postShopReview(
  slug: string,
  body: { name: string; role: string; rating: number; text: string },
): Promise<void> {
  await api(Endpoints.shopReviews(slug), { method: "POST", body: JSON.stringify(body) });
}

export async function deletePageReview(pageId: string, reviewId: string): Promise<PPage> {
  const res = await api<{ page: PPage }>(Endpoints.pageReview(pageId, reviewId), { method: "DELETE" });
  return res.page;
}

export async function fetchShop(slug: string): Promise<{ shop: PShopInfo; products: PProduct[] }> {
  return api(Endpoints.shop(slug));
}

/* Cart checkout: one order for the whole basket (server prices it). */
export async function placeShopCartOrder(
  slug: string,
  payload: { name: string; phone: string; address: string; area: "inside" | "outside"; items: { productId: string; qty: number; size?: string; color?: string; variants?: { name: string; option: string }[] }[] },
): Promise<{ orderId: string; total: number; status: string }> {
  const j = await api<{ order: { orderId: string; total: number; status: string } }>(Endpoints.shopOrder(slug), { method: "POST", body: JSON.stringify(payload) });
  return j.order;
}

export async function unlockWholesale(
  slug: string,
  code: string,
): Promise<{ terms: PWholesaleTerms; products: PProduct[] }> {
  return api(Endpoints.shopWholesale(slug), { method: "POST", body: JSON.stringify({ code }) });
}

export async function placeShopOrder(
  slug: string,
  body: {
    name: string; phone: string; address: string; productId: string; qty: number;
    size?: string; color?: string; variants?: { name: string; option: string }[]; area: "inside" | "outside"; wholesale?: boolean; code?: string;
  },
): Promise<{ orderId: string; total: number; status: string }> {
  const j = await api<{ order: { orderId: string; total: number; status: string } }>(Endpoints.shopOrder(slug), {
    method: "POST",
    body: JSON.stringify(body),
  });
  return j.order;
}

export async function setWholesaleCode(id: string, code: string): Promise<void> {
  await api(Endpoints.wholesaleCode(id), { method: "POST", body: JSON.stringify({ code }) });
}

export async function fetchActivity(id: string): Promise<PActivityItem[]> {
  try {
    const j = await api<{ activity: PActivityItem[] }>(Endpoints.activity(id));
    return j.activity || [];
  } catch {
    return [];
  }
}

export async function fetchServices(): Promise<PService[]> {
  try {
    const j = await api<{ services: PService[] }>(Endpoints.services);
    return j.services || [];
  } catch {
    return [];
  }
}

export async function toggleService(id: string, serviceId: string, on: boolean): Promise<Record<string, boolean>> {
  const j = await api<{ services: Record<string, boolean> }>(Endpoints.serviceToggle(id), {
    method: "POST",
    body: JSON.stringify({ serviceId, on }),
  });
  return j.services || {};
}

export async function connectPage(id: string): Promise<void> {
  await api(Endpoints.connectPage, { method: "POST", body: JSON.stringify({ pageId: id }) });
}

/** The official Meta OAuth dialog URL for this Page (server-built).
 *  `next` is where Facebook sends the owner back to afterwards —
 *  onboarding verifies inline at /apply; setup uses the default. */
export async function fetchFacebookConnectUrl(id: string, next?: string): Promise<string> {
  const j = await api<{ url: string }>(Endpoints.facebookUrl(id, next));
  return j.url;
}

/* ------------------------------ sandbox ----------------------------- */

export interface SandboxReplyItem {
  text: string;
  quickReplies?: { title: string; payload: string }[];
}

export async function sandboxChat(pageId: string, body: { text?: string; payload?: string }): Promise<SandboxReplyItem[]> {
  const j = await api<{ replies: SandboxReplyItem[] }>(Endpoints.sandboxChat, {
    method: "POST",
    body: JSON.stringify({ pageId, userId: "owner-sandbox", ...body }),
  });
  return j.replies || [];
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

export interface PAdminPageRow {
  id: string;
  name: string;
  status: string;
  sample?: boolean;
  connectState: string;
  agentStatus: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  category: string;
  pageUrl: string;
  verified: boolean;
  verifyCode: string;
  ordersToday: number;
  revenueToday: number;
  messagesAnswered: number;
  products: number;
}

export async function fetchAdminPages(): Promise<PAdminPageRow[]> {
  const j = await api<{ pages: PAdminPageRow[] }>(Endpoints.adminPages);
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

/* Extend (or end) a Page's subscription — the admin renewal door
   until online payment exists. Returns the updated Page. */
export async function extendSubscriptionAdmin(id: string, body: { days?: number; plan?: string; action?: "end" }): Promise<PPage> {
  const j = await api<{ page: PPage }>(Endpoints.adminSubscription(id), { method: "POST", body: JSON.stringify(body) });
  return j.page;
}

export interface PAdminUserPage {
  id: string;
  name: string;
  status: string;
  connectState: string;
  fbConnected: boolean;
  verified: boolean;
  products: number;
}

export interface PAdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  pages: PAdminUserPage[];
  orders: number;
  orderValueBDT: number;
}

export async function fetchAdminUsers(): Promise<PAdminUser[]> {
  const j = await api<{ users: PAdminUser[] }>(Endpoints.adminUsers);
  return j.users || [];
}

export interface PAdminPageDetail {
  page: PPage;
  owner: { id: string; name: string; email: string; phone: string; createdAt: string } | null;
  stats: Record<string, number | string>;
  orders: unknown[];
  liveOrders: POrder[];
  usage: { events: number; taps: number; geminiCalls: number; orders: number; orderValueBDT: number };
  activity: { text: string; time: string }[];
  application: PApplication | null;
}

export async function fetchAdminPageDetail(id: string): Promise<PAdminPageDetail> {
  return api<PAdminPageDetail>(Endpoints.adminPageDetail(id));
}
