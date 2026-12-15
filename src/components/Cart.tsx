import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiArrowRight, FiInfo, FiTruck } from "react-icons/fi";
import "../css/Cart.css";
import { useUpdateCartShippingMethodMutation } from "../features/api/cartApi";
import type { TCart, TCartItem } from "../types/TCart";
import { formatPrice } from "../util/util";
import CartAddressManager from "./CartAddressManager";
import CartItemCard from "./CartItemCard";
import ShippingMethodSelector from "./ShippingMethodSelector";

interface CartProps {
  cart: TCart;
  error: string;
  onCheckout: () => void;
  onRemoveItem: (listingId: number) => void;
}

const Cart: React.FC<CartProps> = ({
  cart,
  error,
  onRemoveItem,
  onCheckout,
}) => {
  const { t } = useTranslation();

  const [fetchError, setFetchError] = useState<string>("");

  const [updateCartShippingMethod, { isLoading: isUpdatingShipping }] =
    useUpdateCartShippingMethodMutation();

  const [shippingMethod, setShippingMethod] = useState<string>(
    cart.shippingMethod
  );

  const hasBuyerPaidShipping = cart.cartItemList.some(
    (item) => item.shippingCostPayer !== "SELLER"
  );

  const isPersonalCollection =
    hasBuyerPaidShipping &&
    /PERSONAL|COLLECTION/i.test(cart.shippingMethod);

  useEffect(() => {
    setShippingMethod(cart.shippingMethod);
  }, [cart.shippingMethod]);

  useEffect(() => {
    if (!hasBuyerPaidShipping) {
      setFetchError("");
      setShippingMethod(cart.shippingMethod);
    }
  }, [hasBuyerPaidShipping, cart.shippingMethod]);

  const onShippingMethodChange = async (selected: string) => {
    if (
      !hasBuyerPaidShipping ||
      isUpdatingShipping ||
      selected === cart.shippingMethod
    ) {
      return;
    }

    setShippingMethod(selected);
    setFetchError("");

    try {
      await updateCartShippingMethod(selected).unwrap();
    } catch (err: unknown) {
      const apiError = err as {
        data?: {
          message?: string;
        };
        message?: string;
      };

      setFetchError(
        apiError.data?.message ||
        apiError.message ||
        "Coś poszło nie tak. Something went wrong."
      );

      setShippingMethod(cart.shippingMethod);
    }
  };

  const sellerGroups = Object.values(
    cart.cartItemList.reduce<Record<number, TCartItem[]>>(
      (groups, item) => {
        if (!groups[item.sellerId]) {
          groups[item.sellerId] = [];
        }

        groups[item.sellerId].push(item);

        return groups;
      },
      {}
    )
  );

  const itemTotal = cart.cartItemList.reduce(
    (sum, item) => sum + Number(item.price),
    0
  );

  const shippingCost = cart.cartItemList.reduce(
    (sum, item) => sum + (Number(item.shipping) || 0),
    0
  );

  const totalServiceCharge = cart.cartItemList.reduce(
    (sum, item) => sum + (Number(item.serviceCharge) || 0),
    0
  );

  const finalOrderTotal =
    itemTotal + shippingCost + totalServiceCharge;

  const checkoutDisabled =
    !cart.address ||
    Boolean(error) ||
    cart.cartItemList.length === 0 ||
    (
      hasBuyerPaidShipping &&
      (
        isUpdatingShipping ||
        shippingMethod !== cart.shippingMethod
      )
    );

  return (
    <main className="cart-page">
      <header className="cart-header">
        <h1 className="cart-title">
          {t("cart.header.title")}
        </h1>
      </header>

      {(error || (hasBuyerPaidShipping && fetchError)) && (
        <div className="cart-page__error">
          <p>{error || fetchError}</p>
        </div>
      )}

      <section className="cart-workspace">

        {/* Cart items grouped by seller */}
        <div className="cart-items-feed">

          {sellerGroups.map((sellerItems, index) => {
            const buyerPaidItems = sellerItems.filter(
              (item) => item.shippingCostPayer !== "SELLER"
            );

            const sellerPaidItems = sellerItems.filter(
              (item) => item.shippingCostPayer === "SELLER"
            );

            const totalShipping = buyerPaidItems.reduce(
              (sum, item) =>
                sum + (Number(item.shipping) || 0),
              0
            );

            const groupKey =
              sellerItems[0]?.sellerId ?? index;

            return (
              <div
                key={groupKey}
                className="cart-seller-group border border-gray-200 rounded-lg p-4 bg-white mb-4"
              >
                <div className="cart-seller-header text-sm font-bold text-gray-700 mb-3 border-b border-gray-100 pb-2">
                  {t("cart.seller.label", {
                    defaultValue: "Seller Package",
                  })}
                </div>

                {/* Buyer-paid shipping */}
                {buyerPaidItems.length > 0 && (
                  <div className="cart-shipping-group">

                    {buyerPaidItems.map((item) => (
                      <CartItemCard
                        key={item.cartItemId}
                        item={item}
                        onRemove={onRemoveItem}
                      />
                    ))}

                    <div className="cart-seller-shipping-footer flex items-center justify-between mt-3 pt-3 border-t border-dashed border-gray-200 text-sm">

                      <span className="flex items-center gap-1.5 text-gray-500 font-medium">
                        <FiTruck className="text-teal-700" />

                        {isPersonalCollection
                          ? t(
                            "cart.shipping_payer.personal_collection"
                          )
                          : t(
                            "cart.shipping_payer.buyer"
                          )}
                      </span>

                      <strong className="text-gray-900 font-bold">
                        {formatPrice(totalShipping)} zł
                      </strong>

                    </div>
                  </div>
                )}

                {/* Seller-paid shipping */}
                {sellerPaidItems.length > 0 && (
                  <div className="cart-shipping-group">

                    {sellerPaidItems.map((item) => (
                      <CartItemCard
                        key={item.cartItemId}
                        item={item}
                        onRemove={onRemoveItem}
                      />
                    ))}

                    <div className="cart-seller-shipping-footer flex items-center justify-between mt-3 pt-3 border-t border-dashed border-gray-200 text-sm">

                      <span className="flex items-center gap-1.5 text-gray-500 font-medium">
                        <FiTruck className="text-teal-700" />

                        {t("cart.shipping_payer.seller")}
                      </span>

                      <strong className="cart-free-shipping">
                        {t("cart.shipping_payer.free")}
                      </strong>

                    </div>
                  </div>
                )}

              </div>
            );
          })}

          {/* Shipping selection applies only to buyer-paid items */}
          {hasBuyerPaidShipping && (
            <ShippingMethodSelector
              selectedMethod={shippingMethod}
              onChange={onShippingMethodChange}
            />
          )}

          {/* Delivery address is required for seller-paid shipping too */}
          <CartAddressManager savedAddress={cart.address} />

        </div>

        {/* Order summary */}
        <aside className="cart-summary-sidebar">

          <h2 className="cart-summary-title">
            {t("cart.summary.title")}
          </h2>

          <dl className="cart-summary-ledger">

            <div className="cart-summary-row">
              <dt>{t("cart.summary.subtotal")}</dt>
              <dd>{formatPrice(itemTotal)} zł</dd>
            </div>

            <div className="cart-summary-row">
              <dt>{t("cart.summary.service_charge")}</dt>
              <dd>{formatPrice(totalServiceCharge)} zł</dd>
            </div>

            <div className="cart-summary-row">
              <dt>{t("cart.summary.shipping")}</dt>
              <dd>{formatPrice(shippingCost)} zł</dd>
            </div>

            <div className="cart-summary-row cart-summary-total-row">
              <dt>{t("cart.summary.total")}</dt>
              <dd>{formatPrice(finalOrderTotal)} zł</dd>
            </div>

          </dl>

          {/* Private-seller disclosure */}
          <div className="cart-private-seller-notice">

            <FiInfo
              className="cart-private-seller-icon"
              aria-hidden="true"
            />

            <div className="cart-private-seller-content">

              <strong>
                {t("cart.private_seller.title", {
                  defaultValue:
                    "Rynek sprzedaży przez osoby prywatne",
                })}
              </strong>

              <div className="private-seller-disclaimer">

                <p>
                  {t("cart.private_seller.description", {
                    defaultValue:
                      "Produkty na Kasoa.pl są sprzedawane przez osoby prywatne, a nie przez KASAWA Sp. z o.o. Kasoa.pl udostępnia platformę handlową i pośredniczy w realizacji transakcji. Ochrona konsumencka przysługująca przy zakupach od przedsiębiorców może nie mieć zastosowania do sprzedaży między osobami prywatnymi.",
                  })}
                </p>

                <h4 style={{ display: "none" }}>
                  {t("cart.private_seller.delivery_title", {
                    defaultValue:
                      "Dostawa i odpowiedzialność Sprzedającego",
                  })}
                </h4>

                <p style={{ display: "none" }}>
                  {t("cart.private_seller.delivery_disclaimer", {
                    defaultValue:
                      "Kasoa.pl organizuje odbiór kurierski w imieniu Kupującego po potwierdzeniu zamówienia przez Sprzedającego. Kupujący opłaca dostawę podczas składania zamówienia, a Kasoa.pl nie dolicza marży do kosztu usługi kurierskiej. Jeżeli Sprzedający nie przekaże Towaru kurierowi po zamówieniu odbioru, niezwrócone przez przewoźnika koszty mogą obciążać Kupującego, o ile pozwalają na to obowiązujące przepisy prawa. Kupujący może dochodzić od Sprzedającego naprawienia szkody wynikającej z niewykonania potwierdzonego zamówienia.",
                  })}
                </p>

                <p style={{ display: "none" }}>
                  {t("cart.private_seller.pickup_disclaimer", {
                    defaultValue:
                      "W przypadku odbioru osobistego Sprzedający zobowiązuje się do udostępnienia Towaru w uzgodnionym miejscu i terminie. Jeżeli Sprzedający nie wywiąże się z tego obowiązku, może ponosić odpowiedzialność za uzasadnione i udokumentowane straty Kupującego.",
                  })}
                </p>

              </div>

              <a href="/terms">
                {t("cart.private_seller.terms_link", {
                  defaultValue:
                    "Zapoznaj się z regulaminem serwisu",
                })}
              </a>

            </div>
          </div>

          <button
            type="button"
            className="cart-checkout-btn"
            onClick={onCheckout}
            disabled={checkoutDisabled}
          >
            <span>{t("cart.summary.checkout_btn")}</span>

            <FiArrowRight aria-hidden="true" />
          </button>

          {!cart.address && (
            <p className="cart-checkout-warning">
              {t("cart.summary.address_warning")}
            </p>
          )}

        </aside>
      </section>
    </main>
  );
};

export default Cart;