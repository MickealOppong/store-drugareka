import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAddToCartOfferMutation } from "../features/api/cartApi";
import { trackEvent } from "../util/analytics";

export const useAddToCartOffer = () => {
  const [addToCart] = useAddToCartOfferMutation();
  const { t } = useTranslation();

  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const addItemToCartOffer = async (
    listingId: number,
    offer: number
  ): Promise<boolean> => {
    setError("");
    setIsLoading(true);

    try {
      const response = await addToCart({
        listingId,
        offer,
      }).unwrap();

      // Handle backend soft failures.
      if (response && response.data === false) {
        setError(response.message);
        return false;
      }

      // Record successful offer-based cart addition.
      trackEvent("added_to_cart", {
        listingId,
      });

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

      return false;

    } finally {
      setIsLoading(false);
    }
  };

  return {
    addItemToCartOffer,
    error,
    isLoading,
  } as const;
};