import {
  loadStripe,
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

  const isPolish = i18n.language
    ?.toLowerCase()
    .startsWith("pl");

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
          locale: "pl",
        });

        element = elements.create("paymentMethodMessaging", {
          amount: Math.round(price * 100),
          currency: "PLN",
          countryCode: "PL",
          paymentMethodTypes: ["klarna"],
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
  }, [price]);

  if (!Number.isFinite(price) || price <= 0) {
    return null;
  }

  return (
    <div className="product-details__klarna">
      <div ref={containerRef} />

      {!isPolish && (
        <div className="product-details__klarna-translation">
          <span>
            Buy now, pay later with Klarna.
            View available payment plans above.
          </span>
        </div>
      )}
    </div>
  );
};

export default KlarnaMessaging;