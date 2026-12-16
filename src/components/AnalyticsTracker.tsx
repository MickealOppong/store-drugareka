import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { trackEvent } from "../util/analytics";

const PUBLIC_PATHS = new Set([
  "/",
  "/shop",
  "/sell",
  "/login",
  "/register",
  "/cart",
  "/checkout",
  "/shop/categories",
]);

const AnalyticsTracker = () => {
  const { pathname } = useLocation();

  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    if (previousPath.current === pathname) {
      return;
    }

    previousPath.current = pathname;

    const isTrackable =
      PUBLIC_PATHS.has(pathname) ||
      pathname.startsWith("/shop/listing/") ||
      pathname.startsWith("/category/");

    if (!isTrackable) {
      return;
    }

    trackEvent("page_viewed");
  }, [pathname]);

  return null;
};

export default AnalyticsTracker;