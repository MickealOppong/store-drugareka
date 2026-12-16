import React, {
  useEffect,
  useState,
} from "react";

import { useTranslation } from "react-i18next";

import "../css/CookieBanner.scss";

import {
  DEFAULT_CONSENT,
  getCookieConsent,
  saveCookieConsent,
  type CookieConsent,
} from "../util/cookieConsent";

import {
  trackExternalPageView,
} from "../util/analytics";

const GA_MEASUREMENT_ID = "G-R3RX2X6T6L";
const TIKTOK_PIXEL_ID = "DC97M9JC77U1K7VRIN3G";

const GA_SCRIPT_ID = "kasoa-google-analytics";
const TIKTOK_SCRIPT_ID = "kasoa-tiktok-pixel";

type TrackingWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  ttq?: {
    page?: () => void;
    revokeConsent?: () => void;
    disableCookie?: () => void;
  };
};

// =========================================================
// TRACKABLE PUBLIC PAGES
// =========================================================

const isTrackablePage = (): boolean => {
  const path = window.location.pathname;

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

  return (
    allowedPaths.includes(path) ||
    path.startsWith("/shop/listing/") ||
    path.startsWith("/category/")
  );
};

// =========================================================
// GOOGLE ANALYTICS INITIALISATION
// =========================================================

const initializePerformanceTracking = (): boolean => {
  if (document.getElementById(GA_SCRIPT_ID)) {
    return false;
  }

  const bootstrap = document.createElement("script");

  bootstrap.id = GA_SCRIPT_ID;

  bootstrap.textContent = `
    window['ga-disable-${GA_MEASUREMENT_ID}'] = false;

    window.dataLayer = window.dataLayer || [];

    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };

    window.gtag('js', new Date());

    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });

    window.gtag('config', '${GA_MEASUREMENT_ID}', {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: false
    });

    var ga = document.createElement('script');

    ga.async = true;

    ga.src =
      'https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}';

    document.head.appendChild(ga);
  `;

  document.head.appendChild(bootstrap);

  return true;
};

// =========================================================
// TIKTOK PIXEL INITIALISATION
// =========================================================

const initializeMarketingTracking = (): boolean => {
  if (document.getElementById(TIKTOK_SCRIPT_ID)) {
    return false;
  }

  const bootstrap = document.createElement("script");

  bootstrap.id = TIKTOK_SCRIPT_ID;

  bootstrap.textContent = `
    !function(w,d,t){
      w.TiktokAnalyticsObject=t;

      var ttq=w[t]=w[t]||[];

      ttq.methods=[
        "page","track","identify","instances",
        "debug","on","off","once","ready",
        "alias","group","enableCookie",
        "disableCookie","holdConsent",
        "revokeConsent","grantConsent"
      ];

      ttq.setAndDefer=function(t,e){
        t[e]=function(){
          t.push(
            [e].concat(
              Array.prototype.slice.call(arguments,0)
            )
          )
        }
      };

      for(var i=0;i<ttq.methods.length;i++){
        ttq.setAndDefer(ttq,ttq.methods[i]);
      }

      ttq.instance=function(t){
        for(
          var e=ttq._i[t]||[],n=0;
          n<ttq.methods.length;
          n++
        ){
          ttq.setAndDefer(e,ttq.methods[n]);
        }

        return e;
      };

      ttq.load=function(e,n){
        var r=
          "https://analytics.tiktok.com/i18n/pixel/events.js";

        ttq._i=ttq._i||{};
        ttq._i[e]=[];
        ttq._i[e]._u=r;

        ttq._t=ttq._t||{};
        ttq._t[e]=+new Date;

        ttq._o=ttq._o||{};
        ttq._o[e]=n||{};

        var script=d.createElement("script");

        script.type="text/javascript";
        script.async=true;
        script.src=r+"?sdkid="+e+"&lib="+t;

        d.head.appendChild(script);
      };

      ttq.load('${TIKTOK_PIXEL_ID}');

    }(window,document,'ttq');
  `;

  document.head.appendChild(bootstrap);

  return true;
};

// =========================================================
// INITIALISE AUTHORISED PROVIDERS
// =========================================================

const initializeTracking = (
  consent: CookieConsent
): void => {
  const googleInitialized = consent.performance
    ? initializePerformanceTracking()
    : false;

  const tiktokInitialized = consent.marketing
    ? initializeMarketingTracking()
    : false;

  // Send the initial page view only to newly
  // initialised providers.
  //
  // Internal analytics is not incremented again.

  if (
    isTrackablePage() &&
    (googleInitialized || tiktokInitialized)
  ) {
    trackExternalPageView({
      google: googleInitialized,
      tiktok: tiktokInitialized,
    });
  }
};

// =========================================================
// TRACKING COOKIE CLEANUP
// =========================================================

const GOOGLE_COOKIE_NAMES = [
  "_ga",
  "_gid",
  "_gat",
  "_gac",
  "_gcl",
];

const TIKTOK_COOKIE_NAMES = [
  "_ttp",
  "_tt_enable_cookie",
  "ttcsid",
];

const deleteTrackingCookies = (
  cookieNames: string[]
): void => {
  const hostname = window.location.hostname;

  const domains = new Set<string>([
    hostname,
    `.${hostname}`,
  ]);

  if (
    hostname === "kasoa.pl" ||
    hostname.endsWith(".kasoa.pl")
  ) {
    domains.add("kasoa.pl");
    domains.add(".kasoa.pl");
  }

  const paths = new Set<string>(["/"]);

  const pathSegments =
    window.location.pathname
      .split("/")
      .filter(Boolean);

  let currentPath = "";

  for (const segment of pathSegments) {
    currentPath += `/${segment}`;

    paths.add(currentPath);
    paths.add(`${currentPath}/`);
  }

  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const name = cookie
      .split("=")[0]
      .trim();

    const isTrackingCookie = cookieNames.some(
      (prefix) =>
        name === prefix ||
        name.startsWith(`${prefix}_`)
    );

    if (!isTrackingCookie) {
      continue;
    }

    for (const path of paths) {
      const expiredCookie =
        `${name}=; Max-Age=0; ` +
        `Expires=Thu, 01 Jan 1970 00:00:00 GMT; ` +
        `Path=${path};`;

      // Host-only cookie.
      document.cookie = expiredCookie;

      // Domain-scoped cookie.
      for (const domain of domains) {
        document.cookie =
          `${expiredCookie} Domain=${domain};`;
      }
    }
  }
};

// =========================================================
// WITHDRAW GOOGLE ANALYTICS CONSENT
// =========================================================

const disablePerformanceTracking = (): void => {
  const trackingWindow =
    window as TrackingWindow;

  Object.assign(window, {
    [`ga-disable-${GA_MEASUREMENT_ID}`]: true,
  });

  try {
    trackingWindow.gtag?.(
      "consent",
      "update",
      {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      }
    );
  } catch (error) {
    if (import.meta.env.DEV) {
      console.warn(
        "Google consent withdrawal failed:",
        error
      );
    }
  }

  deleteTrackingCookies(GOOGLE_COOKIE_NAMES);
};

// =========================================================
// WITHDRAW TIKTOK MARKETING CONSENT
// =========================================================

const disableMarketingTracking = (): void => {
  const trackingWindow =
    window as TrackingWindow;

  try {
    trackingWindow.ttq?.revokeConsent?.();
    trackingWindow.ttq?.disableCookie?.();
  } catch (error) {
    if (import.meta.env.DEV) {
      console.warn(
        "TikTok consent withdrawal failed:",
        error
      );
    }
  }

  deleteTrackingCookies(TIKTOK_COOKIE_NAMES);
};

// =========================================================
// OPEN COOKIE SETTINGS FROM FOOTER
// =========================================================

export const openCookieSettings = (): void => {
  window.dispatchEvent(
    new Event("kasoa:cookie-settings")
  );
};

// =========================================================
// COOKIE BANNER COMPONENT
// =========================================================

export const CookieBanner: React.FC = () => {
  const { t } = useTranslation();

  const [isVisible, setIsVisible] =
    useState(false);

  const [showSettings, setShowSettings] =
    useState(false);

  const [preferences, setPreferences] =
    useState<CookieConsent>({
      ...DEFAULT_CONSENT,
    });

  // =======================================================
  // INITIAL CONSENT CHECK
  // =======================================================

  useEffect(() => {
    const storedConsent = getCookieConsent();

    let timer:
      | ReturnType<typeof setTimeout>
      | undefined;

    const open = () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }

      setPreferences(
        getCookieConsent() ?? {
          ...DEFAULT_CONSENT,
        }
      );

      setShowSettings(true);
      setIsVisible(true);
    };

    window.addEventListener(
      "kasoa:cookie-settings",
      open
    );

    if (storedConsent) {
      setPreferences(storedConsent);

      if (!storedConsent.performance) {
        deleteTrackingCookies(
          GOOGLE_COOKIE_NAMES
        );
      }

      if (!storedConsent.marketing) {
        deleteTrackingCookies(
          TIKTOK_COOKIE_NAMES
        );
      }

      initializeTracking(storedConsent);
    } else {
      // Remove accessible tracking cookies
      // left by previous consent versions.

      deleteTrackingCookies(
        GOOGLE_COOKIE_NAMES
      );

      deleteTrackingCookies(
        TIKTOK_COOKIE_NAMES
      );

      timer = setTimeout(() => {
        setIsVisible(true);
      }, 1200);
    }

    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }

      window.removeEventListener(
        "kasoa:cookie-settings",
        open
      );
    };
  }, []);

  // =======================================================
  // APPLY COOKIE PREFERENCES
  // =======================================================

  const applyConsent = (
    consent: CookieConsent
  ): void => {
    const previous =
      getCookieConsent() ?? DEFAULT_CONSENT;

    const performanceWithdrawn =
      previous.performance &&
      !consent.performance;

    const marketingWithdrawn =
      previous.marketing &&
      !consent.marketing;

    // Save first so analytics.ts immediately
    // respects the updated preferences.

    saveCookieConsent(consent);

    setPreferences(consent);
    setIsVisible(false);
    setShowSettings(false);

    if (performanceWithdrawn) {
      disablePerformanceTracking();
    }

    if (marketingWithdrawn) {
      disableMarketingTracking();
    }

    // Reload when consent has been withdrawn.
    // Previously loaded SDKs must not remain active.

    if (
      performanceWithdrawn ||
      marketingWithdrawn
    ) {
      window.location.reload();
      return;
    }

    // Initialise only newly authorised providers.

    initializeTracking(consent);
  };

  // =======================================================
  // ACCEPT ALL
  // =======================================================

  const handleAcceptAll = (): void => {
    applyConsent({
      essential: true,
      performance: true,
      marketing: true,
    });
  };

  // =======================================================
  // ESSENTIAL COOKIES ONLY
  // =======================================================

  const handleRejectAll = (): void => {
    applyConsent({
      ...DEFAULT_CONSENT,
    });
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="cookie-consent-banner">
      <section
        className="cookie-consent-banner__container"
        role="dialog"
        aria-labelledby="cookie-consent-title"
      >
        <h4
          id="cookie-consent-title"
          className="cookie-consent-banner__title"
        >
          {t(
            showSettings
              ? "cookie_banner.settings_title"
              : "cookie_banner.title"
          )}
        </h4>

        {!showSettings ? (
          <>
            <p className="cookie-consent-banner__description">
              {t("cookie_banner.description")}
            </p>

            <div className="cookie-consent-banner__actions">
              <button
                type="button"
                className="
                  cookie-consent-banner__btn
                  cookie-consent-banner__btn--accept
                "
                onClick={handleAcceptAll}
              >
                {t("cookie_banner.btn_accept")}
              </button>

              <button
                type="button"
                className="
                  cookie-consent-banner__btn
                  cookie-consent-banner__btn--reject
                "
                onClick={handleRejectAll}
              >
                {t("cookie_banner.btn_reject")}
              </button>

              <button
                type="button"
                className="
                  cookie-consent-banner__btn
                  cookie-consent-banner__btn--settings
                "
                onClick={() => setShowSettings(true)}
              >
                {t("cookie_banner.btn_settings")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="cookie-consent-banner__preferences">

              {/* Essential cookies */}

              <label className="cookie-consent-banner__category">
                <div>
                  <strong>
                    {t(
                      "cookie_banner.essential.title"
                    )}
                  </strong>

                  <p>
                    {t(
                      "cookie_banner.essential.description"
                    )}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked
                  disabled
                />
              </label>

              {/* Google Analytics */}

              <label className="cookie-consent-banner__category">
                <div>
                  <strong>
                    {t(
                      "cookie_banner.performance.title"
                    )}
                  </strong>

                  <p>
                    {t(
                      "cookie_banner.performance.description"
                    )}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={preferences.performance}
                  onChange={(event) =>
                    setPreferences((previous) => ({
                      ...previous,
                      performance:
                        event.target.checked,
                    }))
                  }
                />
              </label>

              {/* TikTok Pixel */}

              <label className="cookie-consent-banner__category">
                <div>
                  <strong>
                    {t(
                      "cookie_banner.marketing.title"
                    )}
                  </strong>

                  <p>
                    {t(
                      "cookie_banner.marketing.description"
                    )}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={preferences.marketing}
                  onChange={(event) =>
                    setPreferences((previous) => ({
                      ...previous,
                      marketing:
                        event.target.checked,
                    }))
                  }
                />
              </label>
            </div>

            <div className="cookie-consent-banner__actions">
              <button
                type="button"
                className="
                  cookie-consent-banner__btn
                  cookie-consent-banner__btn--accept
                "
                onClick={() =>
                  applyConsent(preferences)
                }
              >
                {t("cookie_banner.btn_save")}
              </button>

              <button
                type="button"
                className="
                  cookie-consent-banner__btn
                  cookie-consent-banner__btn--settings
                "
                onClick={() =>
                  setShowSettings(false)
                }
              >
                {t("cookie_banner.btn_back")}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default CookieBanner;