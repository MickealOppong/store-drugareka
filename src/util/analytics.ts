import { baseUrl } from "../features/api/baseUrl";
import { CookieService, getRolesCookie } from "./util";

const isAdmin = (): boolean => {
  const roles = getRolesCookie();
  return Array.isArray(roles) && roles.includes("ROLE_ADMIN");
};

import {
  hasMarketingConsent,
  hasPerformanceConsent,
} from "./cookieConsent";

const EVENT_MAP = {
  page_viewed: {
    internal: "PAGE_VIEWED",
    google: "page_view",
    tiktok: null,
  },

  category_viewed: {
    internal: "CATEGORY_VIEWED",
    google: "view_item_list",
    tiktok: null,
  },

  product_searched: {
    internal: "PRODUCT_SEARCHED",
    google: "search",
    tiktok: null,
  },
  product_clicked: {
    internal: "PRODUCT_CLICKED",
    google: "select_item",
    tiktok: null,
  },

  search_no_results: {
    internal: "SEARCH_NO_RESULTS",
    google: null,
    tiktok: null,
  },

  sell_clicked: {
    internal: "SELL_CLICKED",
    google: "sell_clicked",
    tiktok: "SellClick",
  },

  registration_started: {
    internal: "REGISTRATION_STARTED",
    google: "registration_started",
    tiktok: null,
  },

  registration_completed: {
    internal: null,
    google: "sign_up",
    tiktok: "CompleteRegistration",
  },


  vip_clicked: {
    internal: "VIP_CLICKED",
    google: "vip_clicked",
    tiktok: null,
  },

  vip_registration_completed: {
    internal: null,
    google: "vip_registration_completed",
    tiktok: "VipRegistrationCompleted",
  },

  listing_started: {
    internal: "LISTING_STARTED",
    google: "listing_started",
    tiktok: null,
  },

  listing_published: {
    internal: null,
    google: "listing_published",
    tiktok: "ListingPublished",
  },

  product_viewed: {
    internal: "PRODUCT_VIEWED",
    google: "view_item",
    tiktok: "ViewContent",
  },

  added_to_cart: {
    internal: "ADDED_TO_CART",
    google: "add_to_cart",
    tiktok: "AddToCart",
  },

  checkout_started: {
    internal: "CHECKOUT_STARTED",
    google: "begin_checkout",
    tiktok: "InitiateCheckout",
  },

  purchase_completed: {
    internal: null,
    google: "purchase",
    tiktok: "Purchase",
  },
} as const;

export type AnalyticsEvent = keyof typeof EVENT_MAP;

type EventParameters = Record<string, unknown> & {
  searchTerm?: string;
  listingId?: number;
  categoryId?: number;
};

type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;

  ttq?: {
    track: (
      event: string,
      parameters?: Record<string, unknown>
    ) => void;

    page: () => void;
  };
};

type ExternalProviders = {
  google?: boolean;
  tiktok?: boolean;
};

const TRACKING_ENDPOINT =
  `${baseUrl.replace(/\/+$/, "")}/api/tracking/event`;

let lastGooglePage: string | null = null;
let lastTikTokPage: string | null = null;

// =========================================================
// NORMALIZE PAGE PATH
// =========================================================

const getPagePath = (): string => {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  if (path.startsWith("/shop/listing/")) {
    return "/product";
  }

  if (
    path.startsWith("/category/") ||
    path === "/shop/categories"
  ) {
    return "/category";
  }

  if (path === "/account/listings/new") return "/sell";

  if (path === "/checkout" || path.startsWith("/checkout/")) {
    return "/checkout";
  }

  const allowedPaths = [
    "/",
    "/shop",
    "/sell",
    "/register",
    "/login",
    "/cart",
    "/vip",
  ];

  return allowedPaths.includes(path)
    ? path
    : "/other";
};

// =========================================================
// TRAFFIC SOURCE
// =========================================================

const getReferralSource = (): string => {
  if (!document.referrer) {
    return "direct";
  }

  try {
    const hostname = new URL(
      document.referrer
    ).hostname.toLowerCase();

    if (hostname === window.location.hostname) {
      return "direct";
    }

    const matchesDomain = (
      domain: string
    ): boolean => {
      return (
        hostname === domain ||
        hostname.endsWith(`.${domain}`)
      );
    };

    if (
      matchesDomain("google.com") ||
      matchesDomain("google.pl")
    ) {
      return "google";
    }

    if (
      matchesDomain("facebook.com") ||
      matchesDomain("fb.com")
    ) {
      return "facebook";
    }

    if (matchesDomain("instagram.com")) {
      return "instagram";
    }

    if (matchesDomain("tiktok.com")) {
      return "tiktok";
    }

    return "referral";
  } catch {
    return "other";
  }
};

// =========================================================
// VALIDATE IDENTIFIERS
// =========================================================

const allowedSources = new Set(["direct", "google", "facebook", "instagram", "tiktok", "referral", "other"]);
let attribution: { trafficSource: string; campaign: string } | undefined;

const getAttribution = () => {
  const params = new URLSearchParams(window.location.search);
  const source = params.get("utm_source")?.trim().toLowerCase();
  const campaign = params.get("utm_campaign")?.trim().toLowerCase() ?? "";
  if (!attribution || source || params.has("utm_campaign")) {
    attribution = {
      trafficSource: source ? (allowedSources.has(source) ? source : "other") : getReferralSource(),
      campaign: /^[a-z0-9_-]{1,100}$/.test(campaign) ? campaign : "",
    };
  }
  return attribution;
};

const normalizeId = (
  value: unknown
): number | undefined => {
  if (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  ) {
    return value;
  }

  return undefined;
};

// =========================================================
// INTERNAL AGGREGATE ANALYTICS
// =========================================================

const trackInternalEvent = (
  event: string,
  parameters: EventParameters = {}
): void => {
  const listingId = normalizeId(
    parameters.listingId
  );

  const categoryId = normalizeId(
    parameters.categoryId
  );

  const payload = {
    event,
    pagePath: getPagePath(),
    ...getAttribution(),
    ...((event === "PRODUCT_SEARCHED" || event === "SEARCH_NO_RESULTS") &&
      typeof parameters.searchTerm === "string" && parameters.searchTerm.length <= 100
      ? { searchTerm: parameters.searchTerm } : {}),

    ...(listingId !== undefined
      ? { listingId }
      : {}),

    ...(categoryId !== undefined
      ? { categoryId }
      : {}),
  };

  const token = CookieService.get("tk");

  void fetch(TRACKING_ENDPOINT, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },

    credentials: "omit",

    referrerPolicy: "no-referrer",

    body: JSON.stringify(payload),

    keepalive: true,
  })
    .then((response) => {
      if (
        !response.ok &&
        import.meta.env.DEV
      ) {
        console.warn(
          "Internal analytics request failed:",
          response.status
        );
      }
    })
    .catch((error) => {
      if (import.meta.env.DEV) {
        console.warn(
          "Internal analytics unavailable:",
          error
        );
      }
    });
};

// =========================================================
// EXTERNAL PAGE VIEWS
// =========================================================

export const trackExternalPageView = (
  providers: ExternalProviders = {
    google: true,
    tiktok: true,
  }
): void => {
  if (typeof window === "undefined" || isAdmin()) {
    return;
  }

  const analyticsWindow =
    window as AnalyticsWindow;

  const pathname = window.location.pathname;

  const allowedPaths = [
    "/",
    "/shop",
    "/sell",
    "/login",
    "/register",
    "/cart",
    "/checkout",
    "/shop/categories",
  ];

  const isTrackable =
    allowedPaths.includes(pathname) ||
    pathname.startsWith("/shop/listing/") ||
    pathname.startsWith("/category/");

  if (!isTrackable) {
    return;
  }

  // In-memory navigation deduplication.
  // Never sent to the internal tracking endpoint.

  const navigationKey =
    `${pathname}:${window.history.state?.key ?? ""}`;

  if (
    providers.google &&
    hasPerformanceConsent() &&
    typeof analyticsWindow.gtag === "function" &&
    lastGooglePage !== navigationKey
  ) {
    try {
      analyticsWindow.gtag(
        "event",
        "page_view",
        {
          page_location:
            window.location.origin + pathname,
        }
      );

      lastGooglePage = navigationKey;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(
          "Google page tracking failed:",
          error
        );
      }
    }
  }

  if (
    providers.tiktok &&
    hasMarketingConsent() &&
    typeof analyticsWindow.ttq?.page === "function" &&
    lastTikTokPage !== navigationKey
  ) {
    try {
      analyticsWindow.ttq.page();

      lastTikTokPage = navigationKey;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(
          "TikTok page tracking failed:",
          error
        );
      }
    }
  }
};

// =========================================================
// GENERAL EVENT TRACKING
// =========================================================

export const trackEvent = (
  event: AnalyticsEvent,
  parameters: EventParameters = {}
): void => {
  if (typeof window === "undefined" || isAdmin()) {
    return;
  }

  const mapping = EVENT_MAP[event];

  if (!mapping) {
    return;
  }

  const analyticsWindow =
    window as AnalyticsWindow;

  // Internal analytics

  if (mapping.internal) {
    try {
      trackInternalEvent(
        mapping.internal,
        parameters
      );
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(
          "Internal analytics tracking failed:",
          error
        );
      }
    }
  }

  // Page views

  if (event === "page_viewed") {
    trackExternalPageView();
    return;
  }

  // Google Analytics

  if (
    mapping.google &&
    hasPerformanceConsent()
  ) {
    try {
      analyticsWindow.gtag?.(
        "event",
        mapping.google,
        parameters
      );
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(
          "Google Analytics tracking failed:",
          error
        );
      }
    }
  }

  // TikTok Pixel

  if (
    mapping.tiktok &&
    hasMarketingConsent()
  ) {
    try {
      analyticsWindow.ttq?.track(
        mapping.tiktok,
        parameters
      );
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn(
          "TikTok Pixel tracking failed:",
          error
        );
      }
    }
  }
};
