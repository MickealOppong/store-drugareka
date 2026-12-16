import { trackEvent } from "../util/analytics";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import "../css/Footer.css";
import { appName } from "../data/data";
import { openCookieSettings } from "./CookieBanner";
import CopyRight from "./CopyRight";
import DeliveryMethods from "./DeliveryMethod";
import LanguageSwitcher from "./LanguageSwitcher";
import PaymentMethods from "./PaymentMethods";
import SocialLinks from "./SocialLinks";
import VipRegistration from "./VipRegistration";

const Footer = () => {
  const { t } = useTranslation();
  const [vipOpen, setVipOpen] = useState(false);

  useEffect(() => {
    const vipShown = sessionStorage.getItem("vip_dialog_shown");

    if (vipShown) return;

    const timer = window.setTimeout(() => {
      setVipOpen(true);
      sessionStorage.setItem("vip_dialog_shown", "true");
    }, 3000);

    return () => window.clearTimeout(timer);
  }, []);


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
              onClick={() => { trackEvent("vip_clicked"); setVipOpen(true); }}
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
        onClose={() => setVipOpen(false)}
      />
    </footer>
  );
};

export default Footer;