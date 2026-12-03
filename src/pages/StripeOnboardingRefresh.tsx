import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loading } from "../components";

const StripeOnboardingRefresh = () => {
  const { t } = useTranslation();

  const started = useRef(false);

  const [stripeError, setStripeError] = useState<string | null>(null);

  const [createMerchant] = useCreateMerchantMutation();

  const handleStartStripeVerification = async () => {
    setStripeError(null);

    try {
      const response = await createMerchant().unwrap();

      const url = response?.data?.url ?? response?.url;

      if (!url) {
        throw new Error(
          t("user_profile.stripe.errors.onboarding_url_missing")
        );
      }

      window.location.replace(url);

    } catch (error) {
      console.error("Unable to refresh Stripe onboarding", error);

      setStripeError(
        t("user_profile.stripe.errors.onboarding_failed")
      );
    }
  };

  useEffect(() => {
    if (started.current) return;

    started.current = true;

    void handleStartStripeVerification();
  }, []);

  if (stripeError) {
    return (
      <div className="stripe-onboarding-refresh">
        <p>{stripeError}</p>

        <button onClick={handleStartStripeVerification}>
          {t("stripe_refresh.retry")}
        </button>
      </div>
    );
  }

  return <Loading />;
};

export default StripeOnboardingRefresh;

function useCreateMerchantMutation(): [any] {
  throw new Error("Function not implemented.");
}
