
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FiArrowRight,
  FiChevronLeft,
  FiChevronRight,
  FiTag,
} from "react-icons/fi";
import { Link } from "react-router";

import appliancesImage from "../assets/category-banners/agd.webp";
import carPartsImage from "../assets/category-banners/czesci-samochodowe.webp";
import furnitureImage from "../assets/category-banners/meble.webp";
import modaImage from "../assets/category-banners/moda.webp";
import watchesImage from "../assets/category-banners/zegarki.jpg";

import "../css/ShopBanner.scss";
import "../css/ShopBannerCarousel.scss";

import { trackEvent } from "../util/analytics";

const AUTOPLAY_INTERVAL = 4500;

const categoryImages = [
  modaImage,
  carPartsImage,
  appliancesImage,
  furnitureImage,
  watchesImage,
];

const ShopBanner = () => {
  const { t } = useTranslation();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    const updateMotionPreference = () => {
      setReducedMotion(mediaQuery.matches);
    };

    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);

    return () => {
      mediaQuery.removeEventListener(
        "change",
        updateMotionPreference,
      );
    };
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion || categoryImages.length < 2) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((current) =>
        (current + 1) % categoryImages.length,
      );
    }, AUTOPLAY_INTERVAL);

    return () => window.clearInterval(interval);
  }, [isPaused, reducedMotion]);

  const previousSlide = () => {
    setActiveIndex((current) =>
      (current - 1 + categoryImages.length) %
      categoryImages.length,
    );
  };

  const nextSlide = () => {
    setActiveIndex((current) =>
      (current + 1) % categoryImages.length,
    );
  };

  return (
    <section
      className="shop-banner"
      aria-labelledby="shop-banner-title"
    >
      <div className="shop-banner__content">
        <span className="shop-banner__eyebrow">
          <FiTag aria-hidden="true" />
          {t("shop.banner.eyebrow")}
        </span>

        <h2 id="shop-banner-title">
          {t("shop.banner.title")}
        </h2>

        <p>{t("shop.banner.description")}</p>

        <Link
          className="shop-banner__cta"
          to="/account/listings/me"
          onClick={() => trackEvent("sell_clicked")}
        >
          {t("shop.banner.cta")}
          <FiArrowRight aria-hidden="true" />
        </Link>

        <span className="shop-banner__note">
          {t("shop.banner.note")}
        </span>
      </div>

      <div
        className="shop-banner__category-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Category images"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={(event) => {
          if (
            !event.currentTarget.contains(event.relatedTarget as Node | null)
          ) {
            setIsPaused(false);
          }
        }}
      >
        <div className="shop-banner__carousel-viewport">
          <div
            className="shop-banner__carousel-track"
            style={{
              transform: `translateX(-${activeIndex * 100}%)`,
            }}
          >
            {categoryImages.map((image, index) => (
              <div
                className="shop-banner__carousel-slide"
                key={image}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${categoryImages.length}`}
                aria-hidden={activeIndex !== index}
              >
                <img
                  src={image}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            className="shop-banner__carousel-arrow shop-banner__carousel-arrow--previous"
            onClick={previousSlide}
            aria-label="Previous image"
          >
            <FiChevronLeft aria-hidden="true" />
          </button>

          <button
            type="button"
            className="shop-banner__carousel-arrow shop-banner__carousel-arrow--next"
            onClick={nextSlide}
            aria-label="Next image"
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>

        <div className="shop-banner__carousel-pagination">
          {categoryImages.map((image, index) => (
            <button
              key={image}
              type="button"
              className={activeIndex === index ? "active" : ""}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={
                activeIndex === index ? "true" : undefined
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default ShopBanner;
