import { CookieService } from "./util";

const CONSENT_KEY = "kasoa_cookie_consent_v2";

const EVENT_MAP = {
  sell_clicked: {
    google: "sell_clicked",
    tiktok: "SellClick",
  },
  registration_completed: {
    google: "sign_up",
    tiktok: "CompleteRegistration",
  },
  listing_published: {
    google: "listing_published",
    tiktok: "ListingPublished",
  },
  product_viewed: {
    google: "view_item",
    tiktok: "ViewContent",
  },
  added_to_cart: {
    google: "add_to_cart",
    tiktok: "AddToCart",
  },
  checkout_started: {
    google: "begin_checkout",
    tiktok: "InitiateCheckout",
  },
  purchase_completed: {
    google: "purchase",
    tiktok: "Purchase",
  },
} as const;

export type AnalyticsEvent = keyof typeof EVENT_MAP;

type EventParameters = Record<string, unknown>;

type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  ttq?: {
    track: (
      event: string,
      parameters?: EventParameters
    ) => void;
    page: () => void;
  };
};

export const hasTrackingConsent = (): boolean => {
  return CookieService.get(CONSENT_KEY) === "all";
};

export const trackEvent = (
  event: AnalyticsEvent,
  parameters: EventParameters = {}
): void => {
  if (typeof window === "undefined") return;
  if (!hasTrackingConsent()) return;

  const analyticsWindow = window as AnalyticsWindow;
  const eventMapping = EVENT_MAP[event];

  // Google Analytics
  try {
    analyticsWindow.gtag?.(
      "event",
      eventMapping.google,
      parameters
    );
  } catch (error) {
    console.error("Google Analytics tracking failed:", error);
  }

  // TikTok Pixel
  try {
    analyticsWindow.ttq?.track(
      eventMapping.tiktok,
      parameters
    );
  } catch (error) {
    console.error("TikTok Pixel tracking failed:", error);
  }
};