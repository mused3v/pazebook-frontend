/**
 * Endpoint map for the Gomostha platform API.
 * The browser never calls the backend directly: every path here is served
 * by the Next.js API route at app/api/platform/[...path]/route.ts, which
 * forwards to the platform backend (Railway). One door for all data.
 */
export const PLATFORM_PROXY = "/api/platform";

export const Endpoints = {
  health: "/health",
  login: "/auth/login",
  me: "/auth/me",
  changePassword: "/auth/change-password",
  pages: "/pages",
  page: (id: string) => `/pages/${encodeURIComponent(id)}`,
  pageConfig: (id: string) => `/pages/${encodeURIComponent(id)}/config`,
  orders: (id: string) => `/pages/${encodeURIComponent(id)}/orders`,
  order: (id: string, orderId: string) => `/pages/${encodeURIComponent(id)}/orders/${encodeURIComponent(orderId)}`,
  orderNotes: (id: string, orderId: string) => `/pages/${encodeURIComponent(id)}/orders/${encodeURIComponent(orderId)}/notes`,
  courier: (id: string) => `/pages/${encodeURIComponent(id)}/courier`,
  bookCourier: (id: string, orderId: string) => `/pages/${encodeURIComponent(id)}/orders/${encodeURIComponent(orderId)}/book-courier`,
  track: (id: string, orderId: string) => `/pages/${encodeURIComponent(id)}/orders/${encodeURIComponent(orderId)}/track`,
  activity: (id: string) => `/pages/${encodeURIComponent(id)}/activity`,
  serviceToggle: (id: string) => `/pages/${encodeURIComponent(id)}/services/toggle`,
  services: "/services",
  connectPage: "/pages/connect",
  facebookUrl: (pageId: string, next?: string) =>
    `/auth/facebook/url?pageId=${encodeURIComponent(pageId)}${next ? `&next=${encodeURIComponent(next)}` : ""}`,
  shop: (slug: string) => `/shop/${encodeURIComponent(slug)}`,
  shopOrder: (slug: string) => `/shop/${encodeURIComponent(slug)}/order`,
  shopSubscribe: (slug: string) => `/shop/${encodeURIComponent(slug)}/subscribe`,
  suggestDescription: (pageId: string) => `/pages/${pageId}/products/suggest-description`,
    shopReviews: (slug: string) => `/shop/${encodeURIComponent(slug)}/reviews`,
  pageReview: (id: string, reviewId: string) => `/pages/${encodeURIComponent(id)}/reviews/${encodeURIComponent(reviewId)}`,
  marketingDrafts: (id: string) => `/pages/${encodeURIComponent(id)}/marketing/drafts`,
  marketingDraftApprove: (id: string, draftId: string) => `/pages/${encodeURIComponent(id)}/marketing/drafts/${encodeURIComponent(draftId)}/approve`,
  marketingDraftReject: (id: string, draftId: string) => `/pages/${encodeURIComponent(id)}/marketing/drafts/${encodeURIComponent(draftId)}/reject`,
  marketingAdvice: (id: string) => `/pages/${encodeURIComponent(id)}/marketing/advice`,
  enquiries: (id: string) => `/pages/${encodeURIComponent(id)}/enquiries`,
  shopWholesale: (slug: string) => `/shop/${encodeURIComponent(slug)}/wholesale`,
  wholesaleCode: (id: string) => `/pages/${encodeURIComponent(id)}/wholesale-code`,
  usage: (id: string) => `/pages/${encodeURIComponent(id)}/usage`,
  sandboxChat: "/sandbox/chat",
  applications: "/applications",
  forgotPassword: "/auth/forgot-password",
  resetPassword: "/auth/reset-password",
  adminOverview: "/admin/overview",
  adminPages: "/admin/pages",
  adminUsers: "/admin/users",
  adminPageDetail: (id: string) => `/admin/pages/${encodeURIComponent(id)}`,
  adminApplications: "/admin/applications",
  adminApplicationDecision: (id: string, decision: "approve" | "reject") =>
    `/admin/applications/${encodeURIComponent(id)}/${decision}`,
  adminVerifyPage: (id: string) => `/admin/pages/${encodeURIComponent(id)}/verify`,
  adminSubscription: (id: string) => `/admin/pages/${encodeURIComponent(id)}/subscription`,
} as const;
