import { useTranslation } from "react-i18next";
import {
  FiArrowRight,
  FiEdit,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiTag,
  FiTruck
} from "react-icons/fi";
import { Link } from "react-router-dom";
import '../css/MobileLanding.css';
import { useGetLandingListingQuery, useGetTop6ProductCategoriesQuery } from "../features/api/storeApi";
import { useAppSelector } from "../store";
import { formatPrice, sanitizeBackendKey, sanitizeCategoryKey } from "../util/util";
import hero from './../assets/hero-large.png';
import heroSmall from './../assets/hero-small.png';
import CookieBanner from "./CookieBanner";
import Footer from "./Footer";
import Loading from "./Loading";

import defImage from '../assets/default.jpeg';
import SEO from "./SEO";

const MobileLanding = () => {
  const { data: topCategories = [], isLoading: isCategoriesLoading } = useGetTop6ProductCategoriesQuery()
  //user id
  const { userId } = useAppSelector((state) => state.userSlice);

  //
  const { t } = useTranslation()



  /**
   *  selected products
   */
  const { data: listings = [] } = useGetLandingListingQuery()





  if (isCategoriesLoading) {
    return <Loading />
  }


  return (
    <main className="mobile-landing">


      <SEO
        title="Kasoa.pl – Kupuj i sprzedawaj z drugiej ręki. Kup teraz, zapłać później."
        description="Odkrywaj wyjątkowe produkty na Kasoa.pl. Wystawiaj przedmioty na sprzedaż bez negocjacji i bez bezpośredniego kontaktu z kupującymi."
        canonical="https://kasoa.pl/"
      />

      <section className="mobile-hero">
        <div className="mobile-hero__content">
          <span className="mobile-hero__eyebrow">
            {t("landing.hero.eyebrow")}
          </span>

          <h1 className="mobile-hero__title">
            {t("landing.hero.title_line1")}
            <br />
            <em>{t("landing.hero.title_line2")}</em>
          </h1>

          <p className="mobile-hero__description">
            {t("landing.hero.description")}
          </p>

          <div className="mobile-hero__actions">
            <Link to="/shop?category=all_0" className="mobile-button mobile-button--primary">
              <span>{t("landing.hero.cta_shop")}</span>
              <FiArrowRight />
            </Link>

            <Link to="/sell" className="mobile-button mobile-button--secondary">
              {t("landing.hero.cta_sell")}
            </Link>
          </div>
        </div>

        {/* HERO IMAGES */}
        <div className="mobile-hero__visual">
          <div className="mobile-hero__image mobile-hero__image--large">
            <img src={hero} alt="Second-hand fashion" />
          </div>

          <div className="mobile-hero__image mobile-hero__image--small">
            <img src={heroSmall} alt="Second-hand accessory" />
          </div>

          <div className="mobile-hero__verified">
            <FiShield />
            <div>
              <strong>{t("landing.hero.floating_badge")}</strong>
              <span>{t("landing.hero.floating_sub")}</span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          TRUST
      ====================================================== */}
      <section className="mobile-trust">
        <div className="mobile-trust__item">
          <FiShield />
          <div>
            <strong>{t("landing.trust_bar.verified_title")}</strong>
            <span>{t("landing.trust_bar.verified_sub")}</span>
          </div>
        </div>

        <div className="mobile-trust__item">
          <FiTruck />
          <div>
            <strong>{t("landing.trust_bar.delivery_title")}</strong>
            <span>{t("landing.trust_bar.delivery_sub")}</span>
          </div>
        </div>

        <div className="mobile-trust__item">
          <FiTag />
          <div>
            <strong>{t("landing.trust_bar.prices_title")}</strong>
            <span>{t("landing.trust_bar.prices_sub")}</span>
          </div>
        </div>

        <div className="mobile-trust__item">
          <FiRefreshCw />
          <div>
            <strong>{t("landing.trust_bar.protection_title")}</strong>
            <span>{t("landing.trust_bar.protection_sub")}</span>
          </div>
        </div>
      </section>

      {/* =====================================================
          CATEGORIES
      ====================================================== */}

      <section className="mobile-categories">
        <div className="mobile-section-heading">
          <div>
            <span className="mobile-section-eyebrow">{t("landing.categories.eyebrow")}</span>
            <h2>{t("landing.categories.title")}</h2>
          </div>

          <Link to="/shop/categories">
            {t("landing.categories.view_all")}
            <FiArrowRight />
          </Link>
        </div>

        <div className="mobile-category-list">
          {topCategories.map((category) => (
            <Link
              key={category.id}
              to={`/shop?category=${category.slug}`}
              className="mobile-category-card"
            >
              <img src={category.image} alt={category.name} />
              <div className="mobile-category-card__overlay">
                <h3> {t(`categories.${sanitizeCategoryKey(category.name)}.name`)}</h3>
                <FiArrowRight />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* =====================================================
          NEW ARRIVALS
      ====================================================== */}

      <section className="mobile-products" style={{ display: 'none' }}>
        <div className="mobile-section-heading">
          <div>
            <span className="mobile-section-eyebrow">{t("landing.new_arrivals.eyebrow")}</span>
            <h2>{t("landing.new_arrivals.title")}</h2>
          </div>

          <Link to="/shop">
            {t("landing.new_arrivals.view_all")}
            <FiArrowRight />
          </Link>
        </div>

        <div className="mobile-product-grid" style={{ display: listings.length === 0 ? 'none' : 'grid' }}>
          {listings.map((product) => (
            <article key={product.listingId} className="mobile-product-card">
              <Link to={`/shop/listing/${product.listingId}`} className="mobile-product-card__media">
                <img src={product?.media[0]?.image ? product.media[0].image : defImage} alt={product.productName} />
              </Link>

              {String(userId) !== 'NaN' || userId !== product.sellerId ? <button
                type="button"
                className="mobile-product-card__favorite"
                aria-label={`Add ${product.productName} to wishlist`}
                onClick={() => {
                  // Add wishlist logic here
                }}
              >
                <FiShoppingBag />
              </button> : <button
                type="button"
                className="mobile-product-card__favorite"
                aria-label={`Add ${product.productName} to wishlist`}
                onClick={() => {
                  // Add wishlist logic here
                }}
              >
                <FiEdit />
              </button>
              }

              <Link to={`/listing/${product.listingId}`} className="mobile-product-card__info">
                <span className="mobile-product-card__condition">
                  {t(`product_conditions.${sanitizeBackendKey(product.productCondition.toLowerCase())}`)}
                </span>
                <h3>{product.productName}</h3>
                <strong>{formatPrice(product.newPrice)} zl</strong>
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* =====================================================
          SELLER CTA
      ====================================================== */}

      <section className="mobile-seller">
        <div className="mobile-seller__content">
          <span className="mobile-section-eyebrow">
            {t("landing.seller_cta.eyebrow")}
          </span>
          <span className="mobile-section-eyebrow">
            {t("landing.seller_cta.sub-eyebrow-1")}
          </span>
          <span className="mobile-section-eyebrow">
            {t("landing.seller_cta.sub-eyebrow-2")}
          </span>

          <h2>
            {t("landing.seller_cta.title_line1")}
            <br />
            <em>{t("landing.seller_cta.title_line2")}</em>
          </h2>

          <p>{t("landing.seller_cta.description")}</p>

          <Link to="/sell" className="mobile-button mobile-button--light">
            <span>{t("landing.seller_cta.cta")}</span>
            <FiArrowRight />
          </Link>
        </div>

        <div className="mobile-seller__steps">
          <div className="mobile-seller__step">
            <span>01</span>
            <div>
              <strong>{t("landing.seller_cta.step1_title")}</strong>
              <p>{t("landing.seller_cta.step1_desc")}</p>
            </div>
          </div>

          <div className="mobile-seller__step">
            <span>02</span>
            <div>
              <strong>{t("landing.seller_cta.step2_title")}</strong>

              <p>{t("landing.seller_cta.step2_desc")}</p>
            </div>
          </div>

          <div className="mobile-seller__step">
            <span>03</span>

            <div>
              <strong>{t("landing.seller_cta.step3_title")}</strong>

              <p>{t("landing.seller_cta.step3_desc")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          FINAL CTA
      ====================================================== */}

      <section className="mobile-final-cta">
        <span className="mobile-section-eyebrow">
          {t("landing.closing_cta.eyebrow", { defaultValue: "DRUGA RĘKA" })}
        </span>

        <h2>
          {t("landing.closing_cta.title_line1", { defaultValue: "Shop better." })}
          <br />
          {t("landing.closing_cta.title_line2", { defaultValue: "Give things another life." })}
        </h2>

        <Link
          to="/shop?category=all_0"
          className="mobile-button mobile-button--primary"
        >
          <span>{t("landing.closing_cta.cta", { defaultValue: "Explore the store" })}</span>
          <FiArrowRight />
        </Link>
      </section>


      {/* =====================================================
          FOOTER
      ====================================================== */}

      <Footer />
      <CookieBanner />
    </main>
  );
};

export default MobileLanding;
