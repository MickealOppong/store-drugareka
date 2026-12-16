import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { useAddToCartMutation } from "../features/api/cartApi";
import { setGuestCartCount } from "../features/slice/cartSlice";
import { trackEvent } from "../util/analytics";
import { CookieService } from "../util/util";

export const useAddToCart = () => {
  const [addToCart] = useAddToCartMutation();
  const token = CookieService.get("tk") || "";
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const addItemToCart = async (
    listingId: number
  ): Promise<boolean> => {
    setError("");
    setIsLoading(true);

    // =====================================================
    // 1. GUEST STORAGE PROTOCOL
    // =====================================================

    if (!token) {
      try {
        const currentCart: number[] = JSON.parse(
          localStorage.getItem("guest_cart") || "[]"
        );

        if (currentCart.includes(listingId)) {
          setError(t("cart.item.reserved"));
          setIsLoading(false);
          return false;
        }

        const updatedCart = [...currentCart, listingId];

        localStorage.setItem(
          "guest_cart",
          JSON.stringify(updatedCart)
        );

        dispatch(setGuestCartCount(updatedCart.length));

        // Record successful guest cart addition.
        trackEvent("added_to_cart", {
          listingId,
        });

        setIsLoading(false);
        return true;

      } catch (e) {
        setError(t("cart.update.failed"));
        setIsLoading(false);
        return false;
      }
    }

    // =====================================================
    // 2. AUTHENTICATED CART
    // =====================================================

    try {
      const response = await addToCart(listingId).unwrap();

      // Handle backend soft failures.
      if (response && response.data === false) {
        setError(response.message);
        setIsLoading(false);
        return false;
      }

      // Record successful authenticated cart addition.
      trackEvent("added_to_cart", {
        listingId,
      });

      setIsLoading(false);
      return true;

    } catch (apiError: any) {
      console.error(
        "Cart transaction lifecycle failure intercept:",
        apiError
      );

      const backendTranslatedMessage =
        apiError?.data?.message;

      if (backendTranslatedMessage) {
        setError(backendTranslatedMessage);
      } else {
        setError(t("cart.update.failed"));
      }

      setIsLoading(false);
      return false;
    }
  };

  return {
    addItemToCart,
    error,
    isLoading,
  } as const;
};