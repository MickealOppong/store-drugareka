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
      : "en";

  useEffect(() => {
    let element: StripePaymentMethodMessagingElement | null = null;
    let disposed = false;

    const initialize = async () => {
      try {

        /*
        console.log("Klarna component initialized");
        console.log("Product price:", price);
        console.log("Stripe locale:", locale);
        console.log("Stripe key configured:", !!publishableKey);

        */

        if (!Number.isFinite(price) || price <= 0) {
          console.warn("Invalid product price");
          return;
        }

        const stripe = await stripePromise;

        if (disposed) return;

        if (!stripe) {
          console.error("Stripe failed to initialize");
          return;
        }

        if (!containerRef.current) {
          console.error("Klarna container not found");
          return;
        }

        //  console.log("Stripe initialized successfully");

        const elements = stripe.elements({
          locale,
        });

        element = elements.create("paymentMethodMessaging", {
          amount: Math.round(price * 100),
          currency: "PLN",
          countryCode: "PL",
          paymentMethodTypes: ["klarna"],
        });

        // console.log("Klarna element created");

        /*
        element.on("ready", () => {
         console.log("Klarna messaging ready:", locale);
        });
*/
        element.mount(containerRef.current);

        // console.log("Klarna mount called");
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