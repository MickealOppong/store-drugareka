import { useState } from "react";

import {
  FiAlertCircle,
  FiBarChart2,
  FiCreditCard,
  FiEye,
  FiMousePointer,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiShoppingCart,
  FiTag,
  FiUserPlus,
  FiUsers,
} from "react-icons/fi";

import type { IconType } from "react-icons";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  useGetTrackingAnalyticsQuery,
} from "../features/api/analyticsApi";

import type {
  TTrackingAnalytics,
  TTrackingEvent,
} from "../types/TAnalytics";

import "../css/Analytics.css";

type AnalyticsTab =
  | "overview"
  | "products"
  | "acquisition"
  | "searches"
  | "campaigns"
  | "google";

interface StatCardProps {
  label: string;
  value: number;
  icon: IconType;
  description?: string;
}

const formatNumber = (value: number): string =>
  new Intl.NumberFormat("pl-PL").format(value);

const formatDate = (value: unknown): string => {
  if (typeof value !== "string") {
    return String(value ?? "");
  }

  const [year, month, day] = value.split("-");

  return year && month && day
    ? `${day}.${month}`
    : value;
};

const StatCard = ({
  label,
  value,
  icon: Icon,
  description,
}: StatCardProps) => (
  <div className="traffic-analytics__stat-card">
    <div className="traffic-analytics__stat-header">
      <span className="traffic-analytics__stat-label">
        {label}
      </span>

      <span className="traffic-analytics__stat-icon">
        <Icon />
      </span>
    </div>

    <strong className="traffic-analytics__stat-value">
      {formatNumber(value)}
    </strong>

    {description && (
      <span className="traffic-analytics__stat-description">
        {description}
      </span>
    )}
  </div>
);

const EmptyState = ({
  message = "No activity recorded for this period.",
}: {
  message?: string;
}) => (
  <div className="traffic-analytics__empty">
    <FiBarChart2 />
    <p>{message}</p>
  </div>
);

const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct",
  google: "Google",
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  referral: "Referral",
  other: "Other",
};

const PAGE_LABELS: Record<string, string> = {
  "/": "Homepage",
  "/shop": "Shop",
  "/sell": "Sell",
  "/register": "Registration",
  "/login": "Login",
  "/cart": "Shopping cart",
  "/checkout": "Checkout",
  "/category": "Categories",
  "/product": "Product details",
  "/vip": "VIP",
  "/other": "Other",
};

const TrafficSources = ({
  data,
}: {
  data: TTrackingAnalytics;
}) => {
  const total = data.trafficSources.reduce(
    (sum, source) => sum + source.pageViews,
    0
  );

  return (
    <div className="traffic-analytics__panel">
      <div className="traffic-analytics__panel-header">
        <div>
          <h2>Traffic sources</h2>
          <p>Page views by recorded referral source</p>
        </div>
      </div>

      {data.trafficSources.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="traffic-analytics__sources">
          {data.trafficSources.map((source) => {
            const percentage =
              total > 0
                ? (source.pageViews / total) * 100
                : 0;

            return (
              <div
                key={source.source}
                className="traffic-analytics__source"
              >
                <div className="traffic-analytics__source-header">
                  <span>
                    {SOURCE_LABELS[source.source] ??
                      source.source}
                  </span>

                  <strong>
                    {formatNumber(source.pageViews)}
                    {" · "}
                    {percentage.toFixed(1)}%
                  </strong>
                </div>

                <div className="traffic-analytics__source-track">
                  <div
                    className="traffic-analytics__source-fill"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const PagePerformance = ({
  data,
}: {
  data: TTrackingAnalytics;
}) => (
  <div className="traffic-analytics__panel">
    <div className="traffic-analytics__panel-header">
      <div>
        <h2>Page performance</h2>
        <p>Most visited sections of the marketplace</p>
      </div>
    </div>

    {data.pages.length === 0 ? (
      <EmptyState />
    ) : (
      <div className="traffic-analytics__table-wrapper">
        <table className="traffic-analytics__table">
          <thead>
            <tr>
              <th>Page</th>
              <th>Views</th>
            </tr>
          </thead>

          <tbody>
            {data.pages.map((page) => (
              <tr key={page.pagePath}>
                <td>
                  {PAGE_LABELS[page.pagePath] ??
                    page.pagePath}
                </td>

                <td>
                  {formatNumber(page.pageViews)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const ProductPerformance = ({
  data,
}: {
  data: TTrackingAnalytics;
}) => (
  <div className="traffic-analytics__panel">
    <div className="traffic-analytics__panel-header">
      <div>
        <h2>Product performance</h2>
        <p>
          Product clicks, views and shopping activity
        </p>
      </div>
    </div>

    {data.products.length === 0 ? (
      <EmptyState />
    ) : (
      <div className="traffic-analytics__table-wrapper">
        <table className="traffic-analytics__table">
          <thead>
            <tr>
              <th>Listing</th>
              <th>Clicks</th>
              <th>Views</th>
              <th>Cart additions</th>
              <th>Checkout starts</th>
            </tr>
          </thead>

          <tbody>
            {data.products.map((product) => (
              <tr key={product.listingId}>
                <td>#{product.listingId}</td>

                <td>
                  {formatNumber(product.clicks)}
                </td>

                <td>
                  {formatNumber(product.views)}
                </td>

                <td>
                  {formatNumber(product.cartAdditions)}
                </td>

                <td>
                  {formatNumber(product.checkoutStarts)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const CategoryPerformance = ({
  data,
}: {
  data: TTrackingAnalytics;
}) => (
  <div className="traffic-analytics__panel">
    <div className="traffic-analytics__panel-header">
      <div>
        <h2>Category performance</h2>
        <p>Category browsing and product interest</p>
      </div>
    </div>

    {data.categories.length === 0 ? (
      <EmptyState />
    ) : (
      <div className="traffic-analytics__table-wrapper">
        <table className="traffic-analytics__table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Views</th>
              <th>Product clicks</th>
              <th>Product views</th>
              <th>Cart additions</th>
              <th>Clicks per view</th>
            </tr>
          </thead>

          <tbody>
            {data.categories.map((category) => {
              const clicksPerView =
                category.views > 0
                  ? category.productClicks / category.views
                  : null;

              return (
                <tr key={category.categoryId}>
                  <td>#{category.categoryId}</td>

                  <td>
                    {formatNumber(category.views)}
                  </td>

                  <td>
                    {formatNumber(category.productClicks)}
                  </td>

                  <td>{formatNumber(category.productViews)}</td>
                  <td>{formatNumber(category.cartAdditions)}</td>
                  <td>
                    {clicksPerView === null
                      ? "—"
                      : clicksPerView.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </div>
);

const DailyActivityChart = ({
  data,
}: {
  data: TTrackingAnalytics;
}) => {
  const hasActivity = data.dailyActivity.some(
    (day) =>
      day.pageViews > 0 ||
      day.productViews > 0 ||
      day.productClicks > 0 ||
      day.cartAdditions > 0 ||
      day.checkoutStarts > 0
  );

  return (
    <div className="traffic-analytics__panel">
      <div className="traffic-analytics__panel-header">
        <div>
          <h2>Daily activity</h2>
          <p>Marketplace engagement over time</p>
        </div>
      </div>

      {!hasActivity ? (
        <EmptyState />
      ) : (
        <div className="traffic-analytics__chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.dailyActivity}
              margin={{
                top: 10,
                right: 12,
                left: -12,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient
                  id="analyticsPageViews"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#68764b"
                    stopOpacity={0.25}
                  />

                  <stop
                    offset="100%"
                    stopColor="#68764b"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#e5e7eb"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
              />

              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />

              <Tooltip labelFormatter={formatDate} />

              <Legend
                wrapperStyle={{ fontSize: 12 }}
              />

              <Area
                type="linear"
                dataKey="pageViews"
                name="Page views"
                stroke="#68764b"
                strokeWidth={2}
                fill="url(#analyticsPageViews)"
                dot={data.dailyActivity.length === 1}
              />

              <Area
                type="linear"
                dataKey="productViews"
                name="Product views"
                stroke="#64748b"
                strokeWidth={2}
                fill="transparent"
                dot={data.dailyActivity.length === 1}
              />

              <Area
                type="linear"
                dataKey="productClicks"
                name="Product clicks"
                stroke="#d97706"
                strokeWidth={2}
                fill="transparent"
                dot={data.dailyActivity.length === 1}
              />

              <Area
                type="linear"
                dataKey="cartAdditions"
                name="Cart additions"
                stroke="#2563eb"
                strokeWidth={2}
                fill="transparent"
                dot={data.dailyActivity.length === 1}
              />

              <Area
                type="linear"
                dataKey="checkoutStarts"
                name="Checkout starts"
                stroke="#9333ea"
                strokeWidth={2}
                fill="transparent"
                dot={data.dailyActivity.length === 1}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

const ActivityTable = ({title, labels, rows}: {title: string; labels: string[]; rows: (string | number)[][]}) => (
  <div className="traffic-analytics__panel">
    <div className="traffic-analytics__panel-header"><div><h2>{title}</h2><p>Recorded activity counts, not unique visitors or conversion rates.</p></div></div>
    {!rows.length ? <EmptyState /> : <div className="traffic-analytics__table-wrapper"><table className="traffic-analytics__table">
      <thead><tr>{labels.map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{row.map((value, j) => <td key={j}>{typeof value === "number" ? formatNumber(value) : value}</td>)}</tr>)}</tbody>
    </table></div>}
  </div>
);

const Analytics = () => {
  const [activeTab, setActiveTab] =
    useState<AnalyticsTab>("overview");

  const [days, setDays] = useState<number>(30);

  const {
    currentData: data,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetTrackingAnalyticsQuery(days, {
    refetchOnMountOrArgChange: true,
  });

  const count = (event: TTrackingEvent): number =>
    data?.totals[event] ?? 0;

  const tabs: {
    key: AnalyticsTab;
    label: string;
  }[] = [
      { key: "overview", label: "Overview" },
      { key: "products", label: "Products & categories" },
      { key: "acquisition", label: "Acquisition" },
      { key: "searches", label: "Searches" },
      { key: "campaigns", label: "Campaigns" },
      { key: "google", label: "Google Analytics" },
    ];

  return (
    <div className="traffic-analytics">
      <header className="traffic-analytics__header">
        <div>
          <h1>Analytics</h1>

          <p>
            Traffic, engagement and marketplace performance
          </p>
        </div>

        <div className="traffic-analytics__controls">
          <select
            aria-label="Analytics date range"
            value={days}
            onChange={(e) =>
              setDays(Number(e.target.value))
            }
          >
            <option value={1}>Today</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>

          <button
            type="button"
            className="traffic-analytics__refresh"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh analytics"
            title="Refresh analytics"
          >
            <FiRefreshCw
              className={isFetching ? "spinning" : ""}
            />
          </button>
        </div>
      </header>

      <nav
        className="traffic-analytics__tabs"
        aria-label="Analytics sections"
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeTab === tab.key}
            className={
              activeTab === tab.key ? "active" : ""
            }
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section
        className="traffic-analytics__content"
        aria-busy={isFetching}
      >
        {activeTab === "google" ? (
          <div className="traffic-analytics__panel">
            <p>Visitor and session reports are available in Google Analytics. Embedded reporting is not connected.</p>
            <a href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer">Open Google Analytics</a>
          </div>
        ) : isError ? (
          <div
            className="traffic-analytics__error"
            role="alert"
          >
            <FiAlertCircle />
            <p>
              Unable to retrieve analytics. Please refresh
              and try again.
            </p>
          </div>
        ) : isLoading || (!data && isFetching) ? (
          <div className="traffic-analytics__empty">
            <FiRefreshCw className="spinning" />
            <p>Loading analytics...</p>
          </div>
        ) : !data ? (
          <EmptyState />
        ) : (
          <>
            <p className="traffic-analytics__period">
              Reporting period: {data.startDate} –{" "}
              {data.endDate}
            </p>

            {activeTab === "overview" && (
              <>
                <div className="traffic-analytics__stats">
                  <StatCard
                    label="Page views"
                    value={count("PAGE_VIEWED")}
                    icon={FiEye}
                    description="Total recorded page views"
                  />

                  <StatCard
                    label="Product views"
                    value={count("PRODUCT_VIEWED")}
                    icon={FiPackage}
                  />

                  <StatCard
                    label="Product clicks"
                    value={count("PRODUCT_CLICKED")}
                    icon={FiMousePointer}
                  />

                  <StatCard
                    label="Category views"
                    value={count("CATEGORY_VIEWED")}
                    icon={FiBarChart2}
                  />

                  <StatCard
                    label="Cart additions"
                    value={count("ADDED_TO_CART")}
                    icon={FiShoppingCart}
                  />

                  <StatCard
                    label="Checkout starts"
                    value={count("CHECKOUT_STARTED")}
                    icon={FiCreditCard}
                  />

                  <StatCard
                    label="Product searches"
                    value={count("PRODUCT_SEARCHED")}
                    icon={FiSearch}
                  />

                  <StatCard
                    label="Sell clicks"
                    value={count("SELL_CLICKED")}
                    icon={FiTag}
                  />
                </div>

                <DailyActivityChart data={data} />

                <div className="traffic-analytics__panel-grid">
                  <TrafficSources data={data} />
                  <PagePerformance data={data} />
                </div>
              </>
            )}

            {activeTab === "products" && (
              <>
                <ProductPerformance data={data} />
                <CategoryPerformance data={data} />

                <div className="traffic-analytics__stats">
                  <StatCard
                    label="Product searches"
                    value={count("PRODUCT_SEARCHED")}
                    icon={FiSearch}
                  />

                  <StatCard
                    label="Searches without results"
                    value={count("SEARCH_NO_RESULTS")}
                    icon={FiAlertCircle}
                  />
                </div>
              </>
            )}

            {activeTab === "searches" && (
              <ActivityTable title="Search performance" labels={["Search term", "Searches", "No results", "No-result rate"]}
                rows={(data.searches ?? []).map(s => [s.searchTerm, s.searches, s.noResults,
                  s.searches > 0 ? `${(100 * s.noResults / s.searches).toFixed(1)}%` : "—"])} />
            )}
            {activeTab === "campaigns" && (
              <>
                <ActivityTable title="Campaign performance" labels={["Campaign", "Source", "Page views", "Product views", "Product clicks", "Sell clicks", "Registration starts", "Listing starts", "Cart additions", "Checkout starts"]} rows={(data.campaigns ?? []).map(c => [c.campaign, c.source, c.pageViews, c.productViews, c.productClicks, c.sellClicks, c.registrationStarts, c.listingStarts, c.cartAdditions, c.checkoutStarts])} />
                <ActivityTable title="Traffic source activity" labels={["Source", "Page views", "Product views", "Sell clicks", "Registration starts", "Cart additions", "Checkout starts"]} rows={data.trafficSources.map(c => [c.source, c.pageViews, c.productViews, c.sellClicks, c.registrationStarts, c.cartAdditions, c.checkoutStarts])} />
              </>
            )}
            {activeTab === "acquisition" && (
              <>
                <div className="traffic-analytics__panel">
                  <div className="traffic-analytics__panel-header">
                    <div>
                      <h2>Seller acquisition</h2>
                      <p>
                        Interest in selling and listing products
                      </p>
                    </div>
                  </div>

                  <div className="traffic-analytics__stats">
                    <StatCard
                      label="Sell clicks"
                      value={count("SELL_CLICKED")}
                      icon={FiTag}
                    />

                    <StatCard
                      label="Listing starts"
                      value={count("LISTING_STARTED")}
                      icon={FiPackage}
                    />

                    <StatCard
                      label="VIP clicks"
                      value={count("VIP_CLICKED")}
                      icon={FiUsers}
                    />
                  </div>
                </div>

                <div className="traffic-analytics__panel">
                  <div className="traffic-analytics__panel-header">
                    <div>
                      <h2>Buyer and account activity</h2>
                      <p>
                        Registration and shopping activity
                      </p>
                    </div>
                  </div>

                  <div className="traffic-analytics__stats">
                    <StatCard
                      label="Registration starts"
                      value={count("REGISTRATION_STARTED")}
                      icon={FiUserPlus}
                    />

                    <StatCard
                      label="Product views"
                      value={count("PRODUCT_VIEWED")}
                      icon={FiEye}
                    />

                    <StatCard
                      label="Cart additions"
                      value={count("ADDED_TO_CART")}
                      icon={FiShoppingCart}
                    />

                    <StatCard
                      label="Checkout starts"
                      value={count("CHECKOUT_STARTED")}
                      icon={FiCreditCard}
                    />
                  </div>
                </div>

                <TrafficSources data={data} />
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
};

export default Analytics;