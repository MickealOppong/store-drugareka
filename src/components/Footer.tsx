import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import "../css/Footer.css";
import { appName } from "../data/data";
import { trackEvent } from "../util/analytics";
import { openCookieSettings } from "./CookieBanner";
import CopyRight from "./CopyRight";
import DeliveryMethods from "./DeliveryMethod";
import LanguageSwitcher from "./LanguageSwitcher";
import PaymentMethods from "./PaymentMethods";
import SocialLinks from "./SocialLinks";
import VipRegistration from "./VipRegistration";

const VIP_SHOWN_KEY = "vip_dialog_shown";

const Footer = () => {
  const { t } = useTranslation();
  const [vipOpen, setVipOpen] = useState(false);
  const vipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Do not automatically show VIP again if it was already displayed.
    if (localStorage.getItem(VIP_SHOWN_KEY) === "true") {
      return;
    }

    vipTimerRef.current = setTimeout(() => {
      // Check again in case another Footer instance already displayed it.
      if (localStorage.getItem(VIP_SHOWN_KEY) === "true") {
        return;
      }

      // Save immediately so route changes and remounts cannot show it again.
      localStorage.setItem(VIP_SHOWN_KEY, "true");
      setVipOpen(true);
    }, 3000);

    return () => {
      if (vipTimerRef.current !== null) {
        clearTimeout(vipTimerRef.current);
        vipTimerRef.current = null;
      }
    };
  }, []);

  const handleVipOpen = () => {
    if (vipTimerRef.current !== null) {
      clearTimeout(vipTimerRef.current);
      vipTimerRef.current = null;
    }

    // Manual opening also counts as having shown the VIP dialog.
    localStorage.setItem(VIP_SHOWN_KEY, "true");

    trackEvent("vip_clicked");
    setVipOpen(true);
  };

  const handleVipClose = () => {
    setVipOpen(false);
  };

  return (
    <footer className="landing-footer">
      <div>
        <div className="landing-footer__brand">
          <Link to="/" className="brand-link">
            {appName}
            <span>.pl</span>
          </Link>

          <p>{t("landing.footer.tagline")}</p>
        </div>

        <div className="landing-footer__links">
          <div>
            <h4>{t("landing.footer.heading_shop")}</h4>

            <Link to="/shop?category=all_0">
              {t("landing.footer.link_all_products")}
            </Link>

            <Link to="/shop/categories">
              {t("landing.footer.link_categories")}
            </Link>

            <Link to="/shop?category=all_0">
              {t("landing.footer.link_new_arrivals")}
            </Link>
          </div>

          <div>
            <h4>{t("landing.footer.heading_sell")}</h4>

            <Link to="/sell">
              {t("landing.footer.link_how_it_works")}
            </Link>

            <Link to="/account/user">
              {t("landing.footer.link_start_selling")}
            </Link>

            <button
              type="button"
              aria-haspopup="dialog"
              onClick={handleVipOpen}
            >
              {t("landing.footer.join_vip")}
            </button>
          </div>

          <div>
            <h4>{t("landing.footer.heading_help")}</h4>

            <Link to="/help">
              {t("landing.footer.link_help_centre")}
            </Link>

            <Link to="/contact">
              {t("landing.footer.link_contact")}
            </Link>

            <Link to="/terms">
              {t("landing.footer.terms")}
            </Link>

            <Link to="/privacy">
              {t("landing.footer.privacy")}
            </Link>

            <button
              type="button"
              onClick={openCookieSettings}
            >
              {t("landing.footer.cookie_settings")}
            </button>
          </div>
        </div>

        <div className="landing-footer__info">
          <PaymentMethods />
          <SocialLinks />
        </div>
      </div>

      <div>
        <DeliveryMethods />
      </div>

      <div>
        <CopyRight />
        <LanguageSwitcher />
      </div>

      <VipRegistration
        open={vipOpen}
        onClose={handleVipClose}
      />
    </footer>
  );
};

export default Footer;