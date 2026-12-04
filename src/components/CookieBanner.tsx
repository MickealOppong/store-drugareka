import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiAlertCircle, FiCheck, FiX } from "react-icons/fi";
import "../css/CookieBanner.scss"; // Attach to your global dashboard layouts
import { CookieService } from "../util/util";

// Only initialize optional tracking after explicit consent.
const CONSENT_KEY = "kasoa_cookie_consent_v2";

const initializeTracking = () => {
  if (CookieService.get(CONSENT_KEY) !== "all") return;
  if (document.getElementById("kasoa-tracking-bootstrap")) return;

  const bootstrap = document.createElement("script");
  bootstrap.id = "kasoa-tracking-bootstrap";
  bootstrap.textContent = `
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', 'G-R3RX2X6T6L');
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=G-R3RX2X6T6L';
    document.head.appendChild(ga);

    !function(w,d,t){
      w.TiktokAnalyticsObject=t;
      var ttq=w[t]=w[t]||[];
      ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
      ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
      for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
      ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
      ttq.load=function(e,n){
        var r="https://analytics.tiktok.com/i18n/pixel/events.js";
        ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;
        ttq._t=ttq._t||{};ttq._t[e]=+new Date;
        ttq._o=ttq._o||{};ttq._o[e]=n||{};
        var script=d.createElement("script");script.type="text/javascript";script.async=true;
        script.src=r+"?sdkid="+e+"&lib="+t;d.head.appendChild(script);
      };
      ttq.load('DC97M9JC77U1K7VRIN3G');
      ttq.page();
    }(window,document,'ttq');
  `;
  document.head.appendChild(bootstrap);
};

// Call from a persistent footer cookie-settings button.
export const openCookieSettings = () => {
  window.dispatchEvent(new Event("kasoa:cookie-settings"));
};

export const CookieBanner: React.FC = () => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    const storedConsent = CookieService.get(CONSENT_KEY);
    const open = () => setIsVisible(true);
    window.addEventListener("kasoa:cookie-settings", open);
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (storedConsent === "all") {
      initializeTracking();
    } else if (storedConsent !== "essential_only") {
      timer = setTimeout(open, 1200);
    }
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener("kasoa:cookie-settings", open);
    };
  }, []);

  const handleAcceptAll = () => {
    CookieService.set(CONSENT_KEY, "all", 180);
    initializeTracking();
    setIsVisible(false);
  };

  const handleRejectAll = () => {
    CookieService.set(CONSENT_KEY, "essential_only", 180);
    setIsVisible(false);
    // Reload to stop already-loaded tracking SDKs after withdrawal.
    if (document.getElementById("kasoa-tracking-bootstrap")) {
      window.location.reload();
    }
  };

  if (!isVisible) return null;

  return (
    <div className="cookie-consent-banner" role="alert" aria-live="assertive">
      <div className="cookie-consent-banner__container">
        <div className="cookie-consent-banner__content">
          <div className="cookie-consent-banner__icon-box">
            <FiAlertCircle />
          </div>
          <div className="cookie-consent-banner__text-frame">
            <h4 className="cookie-consent-banner__title">
              {t("cookie_banner.title", { defaultValue: "We Value Your Privacy" })}
            </h4>
            <p className="cookie-consent-banner__description">
              {t("cookie_banner.description", {
                defaultValue: "Kasoa.pl uses essential cookies for login and shopping carts. With your consent, we also use Google Analytics to measure website usage and TikTok Pixel to measure advertising performance. You can accept all or choose essential cookies only, and change your choice in cookie settings."
              })}
            </p>
          </div>
        </div>

        <div className="cookie-consent-banner__actions">
          <button
            type="button"
            className="cookie-consent-banner__btn cookie-consent-banner__btn--reject"
            onClick={handleRejectAll}
          >
            <FiX />
            <span>{t("cookie_banner.btn_reject", { defaultValue: "Essential Only" })}</span>
          </button>
          <button
            type="button"
            className="cookie-consent-banner__btn cookie-consent-banner__btn--accept"
            onClick={handleAcceptAll}
          >
            <FiCheck />
            <span>{t("cookie_banner.btn_accept", { defaultValue: "Accept All" })}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieBanner;
