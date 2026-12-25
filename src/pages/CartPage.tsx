
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FiShoppingBag } from "react-icons/fi";
import { Link } from "react-router-dom";

import { Cart } from "../components/index";
import "../css/Cart.css";
import {
  useGetBuyerCartQuery,
  useRemoveCartItemMutation,
} from "../features/api/cartApi";
import { useCheckoutBuyerStripeMutation } from "../features/api/checkoutApi";
import type { TCart } from "../types/TCart";
import type { TResponseDto } from "../types/TResponseDto";
import { trackEvent } from "../util/analytics";

const CartPage = () => {
  const { data: cart, isLoading: cartLoading } = useGetBuyerCartQuery();
  const { t } = useTranslation();

  const [deleteItem] = useRemoveCartItemMutation();
  const [checkout] = useCheckoutBuyerStripeMutation();

  const [error, setError] = useState<string>("");

  const handleRemoveItem = async (listingId: number) => {
    try {
      await deleteItem(listingId).unwrap();
    } catch (error) {
      console.error("Failed to remove item from bag:", error);
    }
  };

  const handleCheckout = async () => {
    try {
      setError("");

      const response = await checkout().unwrap();
      const { httpStatus, data, message } = response as TResponseDto;

      if (httpStatus === 200 && data) {
        const checkoutUrl = data as string;

        // Validate the Stripe Checkout URL.
        const parsedUrl = new URL(checkoutUrl);

        if (parsedUrl.protocol !== "https:") {
          throw new Error("Invalid Stripe Checkout URL");
        }

        trackEvent("checkout_started");

        if (Capacitor.isNativePlatform()) {
          // Android: Open Stripe Checkout in Chrome Custom Tab.
          await Browser.open({
            url: checkoutUrl,
          });
        } else {
          // Web: Redirect to Stripe Checkout normally.
          window.location.assign(checkoutUrl);
        }

        return;
      }

      if ([400, 403, 500].includes(httpStatus)) {
        setError(message || "Unable to initialize checkout.");
        return;
      }

      setError(message || "Unable to initialize checkout.");
    } catch (error) {
      console.error("Checkout transaction initialization failure:", error);
      setError("Unable to open checkout. Please try again.");
    }
  };

  if (cartLoading) {
    return (
      <div id="cart-loading-screen">
        <div id="cart-loading-spinner" />
      </div>
    );
  }

  if (!cart || cart.cartItemList.length === 0) {
    return (
      <div className="cart-empty-view" id="cart-empty-view">
        <div className="cart-empty-icon-wrap">
          <FiShoppingBag />
        </div>

        <h2 className="cart-empty-title">
          {t("cart_page.empty.title")}
        </h2>

        <p className="cart-empty-text">
          {t("cart_page.empty.description")}
        </p>

        <Link to="/shop" className="cart-empty-link">
          {t("cart_page.empty.continue_btn")}
        </Link>
      </div>
    );
  }

  return (
    <Cart
      error={error}
      cart={cart as TCart}
      onRemoveItem={handleRemoveItem}
      onCheckout={handleCheckout}
    />
  );
};

export default CartPage;
