import { useTranslation } from "react-i18next";
import { FiEdit, FiHeart, FiShoppingCart, FiTruck } from "react-icons/fi";
import { Link } from "react-router-dom";

import "../css/ProductListing.css";

import type { TListTrans } from "../types/TListTrans";
import { trackEvent } from "../util/analytics";
import { formatPrice, sanitizeBackendKey } from "../util/util";

interface ProductListingProps {
  product: TListTrans;
  isWishlisted: boolean;
  isOwner: boolean;
  variant?: "shop" | "category";
  onToggleWishlist: (listingId: number) => void;
  onAddToCart: (listingId: number) => void;
  onEdit: (listingId: number) => void;
  onView?: (listingId: number) => void;
  onProductClick?: (listingId: number) => void;
}

const ProductListing = ({
  product,
  isWishlisted,
  isOwner,
  variant = "shop",
  onToggleWishlist,
  onAddToCart,
  onEdit,
  onView,
  onProductClick,
}: ProductListingProps) => {
  const { t } = useTranslation();
  const isCategory = variant === "category";

  const discount =
    product.oldPrice > 0 && product.oldPrice > product.newPrice
      ? Math.round(
        ((product.oldPrice - product.newPrice) / product.oldPrice) * 100,
      )
      : 0;

  const displayedPrice = product.newPrice + (product.serviceCharge ?? 0);
  const cardClass = isCategory ? "category-product-card" : "shop-product-card";

  const addToCartLabel = t("shop.product.add_to_cart", {
    defaultValue: "Add to cart",
  });

  const productUrl = `/shop/listing/${product.productSlug}?listing=${product.listingId}`;

  const handleProductClick = () => {
    onView?.(product.listingId);

    if (onProductClick) {
      onProductClick(product.listingId);
    } else {
      trackEvent("product_clicked", {
        listingId: product.listingId,
      });
    }
  };

  return (
    <article className={cardClass}>
      <div className={`${cardClass}__media`}>
        <Link
          to={productUrl}
          onClick={handleProductClick}
          className={`${cardClass}__image-link`}
        >
          <img
            src={product.media?.[0]?.image}
            alt={product.productName}
            loading="lazy"
          />
        </Link>

        {discount > 0 && (
          <span className={`${cardClass}__discount`}>-{discount}%</span>
        )}

        {!isOwner && (
          <button
            type="button"
            className={`${cardClass}__wishlist ${isWishlisted ? "active" : ""}`}
            onClick={() => onToggleWishlist(product.listingId)}
            aria-label={t("shop.product.add_wishlist", {
              defaultValue: "Add to wishlist",
            })}
            aria-pressed={isWishlisted}
          >
            <FiHeart />
          </button>
        )}
      </div>

      <div className={`${cardClass}__content`}>
        <span className={`${cardClass}__brand`}>{product.brand}</span>

        <h2>
          {isCategory ? (
            <Link to={productUrl} onClick={handleProductClick}>
              {product.productName}
            </Link>
          ) : (
            product.productName
          )}
        </h2>

        <div className={`${cardClass}__condition`}>
          <span>
            {t(
              `product_conditions.conditions.${sanitizeBackendKey(
                product.productCondition.toLowerCase(),
              )}`,
              { defaultValue: product.productCondition },
            )}
          </span>
        </div>

        <div className={`${cardClass}__actions product-listing__actions`}>
          {isOwner ? (
            <button
              type="button"
              className={`${cardClass}__buy product-listing__action`}
              aria-label={t("shop.product.edit_listing", {
                defaultValue: "Edit listing",
              })}
              onClick={() => onEdit(product.listingId)}
            >
              <FiEdit />
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`${cardClass}__buy product-listing__action`}
                aria-label={addToCartLabel}
                title={addToCartLabel}
                onClick={() => onAddToCart(product.listingId)}
              >
                <FiShoppingCart aria-hidden="true" />
              </button>

            </>
          )}
        </div>

        <div className={`${cardClass}__bottom product-listing__footer`}>
          <div className="shop-product-card__price product-listing__price">
            <strong>{formatPrice(displayedPrice)} zł</strong>

            {product.serviceCharge > 0 && (
              <span className="shop-product-card__service">
                {t("shop.product.service_charge_included")}
              </span>
            )}

            <span className="shop-product-card__delivery">
              <FiTruck />
              {t("shop.product.delivery_cost_extra")}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductListing;
