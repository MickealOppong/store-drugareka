import {
  loadStripe,
  type StripeElementLocale,
  type StripePaymentMethodMessagingElement,
} from "@stripe/stripe-js";

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import "../css/KlarnaMessagng.css";

const publishableKey =
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : Promise.resolve(null);

interface Props {
  price: number;
}

const KlarnaMessaging = ({ price }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const { i18n } = useTranslation();

  const locale: StripeElementLocale =
    i18n.language?.toLowerCase().startsWith("pl")
      ? "pl"
      : "en-GB";

  useEffect(() => {
    let element: StripePaymentMethodMessagingElement | null = null;
    let disposed = false;

    const initialize = async () => {
      try {
        if (!Number.isFinite(price) || price <= 0) return;

        const stripe = await stripePromise;

        if (disposed || !stripe || !containerRef.current) {
          return;
        }

        const elements = stripe.elements({
          locale,
        });

        element = elements.create("paymentMethodMessaging", {
          amount: Math.round(price * 100),
          currency: "PLN",
          countryCode: locale === "pl" ? "PL" : "GB",
          paymentMethodTypes: ["klarna"],
        });

        element.on("ready", () => {
          console.log("Klarna messaging ready", {
            locale,
            width: containerRef.current?.clientWidth,
            height: containerRef.current?.clientHeight,
          });
        });

        element.mount(containerRef.current);


      } catch (error) {
        console.error("Klarna initialization failed:", error);
      }
    };

    initialize();

    return () => {
      disposed = true;
      element?.destroy();
    };
  }, [price, locale]);

  return (
    <div
      className="product-details__klarna"
      ref={containerRef}
    />
  );
};

export default KlarnaMessaging;