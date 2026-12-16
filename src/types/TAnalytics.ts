export type TTrackingEvent =
  | "PAGE_VIEWED"
  | "CATEGORY_VIEWED"
  | "PRODUCT_VIEWED"
  | "PRODUCT_CLICKED"
  | "PRODUCT_SEARCHED"
  | "SEARCH_NO_RESULTS"
  | "SELL_CLICKED"
  | "REGISTRATION_STARTED"
  | "VIP_CLICKED"
  | "LISTING_STARTED"
  | "ADDED_TO_CART"
  | "CHECKOUT_STARTED";

export type TDailyActivity = {
  date: string;
  pageViews: number;
  productViews: number;
  productClicks: number;
  cartAdditions: number;
  checkoutStarts: number;
};

export type TTrafficSource = {
  source: string;
  pageViews: number;
  productViews: number;
  sellClicks: number;
  registrationStarts: number;
  cartAdditions: number;
  checkoutStarts: number;
};

export type TPagePerformance = {
  pagePath: string;
  pageViews: number;
};

export type TProductPerformance = {
  listingId: number;
  clicks: number;
  views: number;
  cartAdditions: number;
  checkoutStarts: number;
};

export type TCategoryPerformance = {
  categoryId: number;
  views: number;
  productClicks: number;
  productViews: number;
  cartAdditions: number;
};

export type TCampaignPerformance = {
  campaign: string;
  source: string;
  pageViews: number;
  productViews: number;
  productClicks: number;
  sellClicks: number;
  registrationStarts: number;
  listingStarts: number;
  cartAdditions: number;
  checkoutStarts: number;
};

export type TTrackingAnalytics = {
  startDate: string;
  endDate: string;

  totals: Partial<Record<TTrackingEvent, number>>;

  dailyActivity: TDailyActivity[];
  trafficSources: TTrafficSource[];
  pages: TPagePerformance[];
  products: TProductPerformance[];
  categories: TCategoryPerformance[];
  campaigns: TCampaignPerformance[];
  searches: { searchTerm: string; searches: number; noResults: number }[];
};

// Maintain compatibility with existing imports.
export type TrackingAnalytics = TTrackingAnalytics;