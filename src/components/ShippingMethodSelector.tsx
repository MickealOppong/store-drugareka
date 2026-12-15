import React from "react";
import { useTranslation } from "react-i18next";
import {
  FiBox,
  FiCheckCircle,
  FiHome,
  FiLayers,
  FiMapPin,
  FiTruck,
} from "react-icons/fi";
import "../css/ShippingMethodSelector.css";
import { CHECKOUT_OPTIONS } from "../data/data";

interface ShippingMethodSelectorProps {
  selectedMethod: string;
  onChange: (method: string) => void;
  hasBuyerPaidShipping?: boolean;
}

const normalizeMethod = (value: string) =>
  (value || "").toUpperCase().replace(/[^A-Z]/g, "");

const isPersonalCollectionMethod = (value: string) => {
  const normalized = normalizeMethod(value);

  return (
    normalized.includes("PERSONAL") ||
    normalized.includes("COLLECTION")
  );
};

const getDeliveryIcon = (label: string) => {
  if (!label) return <FiBox />;

  const cleanLabel = label.trim().toUpperCase();

  if (isPersonalCollectionMethod(cleanLabel)) {
    return <FiMapPin />;
  }

  if (
    cleanLabel.includes("HOME") ||
    cleanLabel.includes("COURIER") ||
    cleanLabel.includes("DPD")
  ) {
    return <FiTruck />;
  }

  if (
    cleanLabel.includes("LOCKER") ||
    cleanLabel.includes("INPOST") ||
    cleanLabel.includes("PACZKOMAT")
  ) {
    return <FiBox />;
  }

  if (
    cleanLabel.includes("PICKUP") ||
    cleanLabel.includes("POINT") ||
    cleanLabel.includes("ZABKA")
  ) {
    return <FiMapPin />;
  }

  if (
    cleanLabel.includes("POST") ||
    cleanLabel.includes("POCZTA")
  ) {
    return <FiHome />;
  }

  return <FiLayers />;
};

export const ShippingMethodSelector: React.FC<
  ShippingMethodSelectorProps
> = ({
  selectedMethod,
  onChange,
  hasBuyerPaidShipping = true,
}) => {
    const { t } = useTranslation();

    const isPersonalCollection =
      isPersonalCollectionMethod(selectedMethod);

    const availableOptions = hasBuyerPaidShipping
      ? CHECKOUT_OPTIONS
      : CHECKOUT_OPTIONS.filter((option) =>
        isPersonalCollectionMethod(option.value)
      );

    const defaultDeliveryOption = CHECKOUT_OPTIONS.find(
      (option) =>
        normalizeMethod(option.value).includes("COURIER") ||
        normalizeMethod(option.value).includes("HOME")
    );

    const sellerDeliveryMethod =
      defaultDeliveryOption?.value ??
      CHECKOUT_OPTIONS.find(
        (option) =>
          !isPersonalCollectionMethod(option.value)
      )?.value;

    return (
      <div className="mkt-shipping-selector">
        <h3 className="mkt-shipping-selector__title">
          {t("cart.shipping_selector.title", {
            defaultValue: "Delivery Method",
          })}
        </h3>

        <p className="mkt-shipping-selector__description">
          {hasBuyerPaidShipping
            ? t("cart.shipping_selector.description", {
              defaultValue:
                "Choose how you want your package dispatched.",
            })
            : t(
              "cart.shipping_selector.seller_paid_description"
            )}
        </p>

        <div className="mkt-shipping-selector__grid">

          {/* Seller-managed delivery */}
          {!hasBuyerPaidShipping && sellerDeliveryMethod && (
            <button
              type="button"
              className={`mkt-shipping-option ${!isPersonalCollection
                ? "mkt-shipping-option--selected"
                : ""
                }`}
              onClick={() =>
                onChange(sellerDeliveryMethod)
              }
              aria-pressed={!isPersonalCollection}
            >
              <div className="mkt-shipping-option__icon-wrapper">
                <FiTruck />
              </div>

              <div className="mkt-shipping-option__body">
                <strong className="mkt-shipping-option__label">
                  {t(
                    "cart.shipping_selector.seller_delivery_label"
                  )}
                </strong>

                <small className="mkt-shipping-option__hint">
                  {t(
                    "cart.shipping_selector.seller_delivery_description"
                  )}
                </small>
              </div>

              <div className="mkt-shipping-option__check">
                <FiCheckCircle />
              </div>
            </button>
          )}

          {/* Existing delivery options */}
          {availableOptions.map((option) => {
            const isSelected =
              normalizeMethod(selectedMethod) ===
              normalizeMethod(option.value);

            return (
              <button
                key={option.value}
                type="button"
                className={`mkt-shipping-option ${isSelected
                  ? "mkt-shipping-option--selected"
                  : ""
                  }`}
                onClick={() => onChange(option.value)}
                aria-pressed={isSelected}
              >
                <div className="mkt-shipping-option__icon-wrapper">
                  {getDeliveryIcon(option.label)}
                </div>

                <div className="mkt-shipping-option__body">
                  <strong className="mkt-shipping-option__label">
                    {t(
                      `cart.checkoutOptions.${option.value}.label`
                    )}
                  </strong>

                  <small className="mkt-shipping-option__hint">
                    {t(
                      `cart.checkoutOptions.${option.value}.desc`
                    )}
                  </small>
                </div>

                <div className="mkt-shipping-option__check">
                  <FiCheckCircle />
                </div>
              </button>
            );
          })}
        </div>

        {/* Personal collection disclaimer */}
        {isPersonalCollection && (
          <div
            className="mkt-shipping-selector__collection-disclaimer"
            role="alert"
            aria-live="polite"
          >
            <strong>
              {t(
                "cart.shipping_selector.personal_collection_disclaimer_title",
                {
                  defaultValue:
                    "Personal collection — important notice",
                }
              )}
            </strong>

            <p>
              {t(
                "cart.shipping_selector.personal_collection_disclaimer",
                {
                  defaultValue:
                    "By choosing personal collection, you acknowledge that collection is arranged and undertaken at your own risk. KASAWA sp. z o.o., the operator of Kasoa.pl, is not responsible for incidents, injury, loss, damage or disputes arising from or in connection with the personal collection process, to the extent permitted by applicable law.",
                }
              )}
            </p>
          </div>
        )}
      </div>
    );
  };

export default ShippingMethodSelector;