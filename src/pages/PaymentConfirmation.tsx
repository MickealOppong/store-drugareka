
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiShoppingBag,
  FiXCircle,
} from "react-icons/fi";
import { Link, useSearchParams } from "react-router-dom";
import { Loading } from "../components";
import "../css/PaymentConfirmation.scss";
import { useGetPaymentStatusQuery } from "../features/api/checkoutApi";
import { trackEvent } from "../util/analytics";

export const PaymentConfirmation: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  const orderNumber = searchParams.get("orderNumber");
  const sessionId = searchParams.get("session_id");

  // PayU uses orderNumber; Stripe success uses session_id;
  // Stripe cancellation uses orderNumber.
  const paymentId = orderNumber || sessionId;

  const [pollingEnabled, setPollingEnabled] = useState(true);
  const purchaseTracked = useRef(false);

  const {
    data: status,
    isLoading,
    isFetching,
    error,
  } = useGetPaymentStatusQuery(paymentId ?? "", {
    skip: !paymentId,
    pollingInterval: pollingEnabled ? 5000 : 0,
    refetchOnMountOrArgChange: true,
  });

  const isFinalStatus =
    status === "PAID" ||
    status === "CANCELLED" ||
    status === "FAILED";

  // Scroll to the top when the confirmation page opens.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Start polling again when a different payment is opened.
  useEffect(() => {
    setPollingEnabled(true);
    purchaseTracked.current = false;
  }, [paymentId]);

  // Stop polling only after the backend confirms a final status.
  useEffect(() => {
    if (isFinalStatus) {
      setPollingEnabled(false);
    }
  }, [isFinalStatus]);

  // Track a successful purchase once.
  useEffect(() => {
    if (status === "PAID" && !purchaseTracked.current) {
      purchaseTracked.current = true;
      trackEvent("purchase_completed");
    }
  }, [status]);

  // STATE 1: No payment identifier.
  if (!paymentId) {
    return (
      <main className="payment-status payment-status--cancelled">
        <section className="payment-status__card">
          <div className="payment-status__icon-wrapper payment-status__icon-wrapper--cancelled">
            <FiXCircle />
          </div>

          <h1 className="payment-status__title">
            {t("payment_confirmation.cancelled.title")}
          </h1>

          <p className="payment-status__description">
            {t("payment_confirmation.cancelled.description")}
          </p>

          <Link
            to="/cart"
            className="payment-status__cta-btn payment-status__cta-btn--secondary"
          >
            {t("payment_confirmation.cancelled.cta_retry")}
          </Link>
        </section>
      </main>
    );
  }

  // STATE 2: Initial API request.
  if (isLoading && !status) {
    return (
      <main className="payment-status payment-status--loading">
        <section className="payment-status__card">
          <Loading />

          <p
            className="payment-status__loading-text"
            style={{ marginTop: "1rem", fontWeight: 600 }}
          >
            {t("payment_confirmation.loading.title", {
              defaultValue: "Please be patient...",
            })}
          </p>

          <p
            className="payment-status__loading-subtext"
            style={{ color: "var(--color-text-muted, #64748b)" }}
          >
            {t("payment_confirmation.loading.desc", {
              defaultValue: "Confirming payment with bank servers...",
            })}
          </p>
        </section>
      </main>
    );
  }

  // STATE 3: API request failed.
  // Polling remains enabled so temporary errors can recover.
  if (error && !status) {
    return (
      <main className="payment-status payment-status--error">
        <section className="payment-status__card">
          <div className="payment-status__icon-wrapper payment-status__icon-wrapper--error">
            <FiAlertCircle />
          </div>

          <h1 className="payment-status__title">
            {t("payment_confirmation.error.title")}
          </h1>

          <p className="payment-status__description">
            {t("payment_confirmation.error.description")}
          </p>

          {pollingEnabled && (
            <p className="payment-status__loading-subtext">
              {isFetching
                ? "Checking payment status..."
                : "We will try checking again automatically."}
            </p>
          )}

          <Link
            to="/cart"
            className="payment-status__cta-btn payment-status__cta-btn--secondary"
          >
            {t("payment_confirmation.error.cta_back")}
          </Link>
        </section>
      </main>
    );
  }

  // STATE 4: Payment is still processing.
  if (!isFinalStatus) {
    return (
      <main className="payment-status payment-status--processing">
        <section className="payment-status__card">
          <div className="payment-status__icon-wrapper payment-status__icon-wrapper--processing spinning-icon">
            <FiClock />
          </div>

          <h1 className="payment-status__title">
            {t("payment_confirmation.processing.title", {
              defaultValue: "Processing your payment...",
            })}
          </h1>

          <p className="payment-status__description">
            {t("payment_confirmation.processing.description", {
              defaultValue:
                "Your transaction is currently being finalized. This can take a few moments. Please do not close or refresh this page.",
            })}
          </p>

          {isFetching && (
            <p className="payment-status__loading-subtext">
              Checking payment status...
            </p>
          )}
        </section>
      </main>
    );
  }

  // STATE 5: Payment cancelled or failed.
  if (status === "CANCELLED" || status === "FAILED") {
    return (
      <main className="payment-status payment-status--cancelled">
        <section className="payment-status__card">
          <div className="payment-status__icon-wrapper payment-status__icon-wrapper--cancelled">
            <FiXCircle />
          </div>

          <span className="payment-status__eyebrow">
            {t("payment_confirmation.cancelled.eyebrow")}
          </span>

          <h1 className="payment-status__title">
            {t("payment_confirmation.cancelled.title")}
          </h1>

          <p className="payment-status__description">
            {t("payment_confirmation.cancelled.description")}
          </p>

          <Link
            to="/cart"
            className="payment-status__cta-btn payment-status__cta-btn--secondary"
          >
            {t("payment_confirmation.cancelled.cta_retry")}
          </Link>
        </section>
      </main>
    );
  }

  // STATE 6: Payment successfully verified by the backend.
  if (status === "PAID") {
    return (
      <main className="payment-status payment-status--success">
        <section className="payment-status__card">
          <div className="payment-status__icon-wrapper payment-status__icon-wrapper--success">
            <FiCheckCircle />
          </div>

          <span className="payment-status__eyebrow">
            {t("payment_confirmation.success.eyebrow")}
          </span>

          <h1 className="payment-status__title">
            {t("payment_confirmation.success.title")}
          </h1>

          <p className="payment-status__description">
            {t("payment_confirmation.success.description")}
          </p>

          <div
            className="payment-status__session-badge"
            style={{ display: "none" }}
          >
            <span>
              {t("payment_confirmation.success.session_label")}:{" "}
            </span>
            <code>#{paymentId.substring(0, 30)}</code>
          </div>

          <div className="payment-status__hint-box">
            <strong className="payment-status__hint-title">
              {t("payment_confirmation.success.next_steps_title")}
            </strong>

            <p className="payment-status__hint-desc">
              {t("payment_confirmation.success.next_steps_desc")}
            </p>
          </div>

          <p className="payment-status__support-text">
            {t("payment_confirmation.success.support_hint")}{" "}
            <a
              href="mailto:kontakt@kasoa.pl"
              className="payment-status__link"
            >
              kontakt@kasoa.pl
            </a>
          </p>

          <Link
            to="/account/user"
            className="payment-status__cta-btn"
          >
            <FiShoppingBag />{" "}
            {t("payment_confirmation.success.cta_continue")}
          </Link>
        </section>
      </main>
    );
  }

  return null;
};

export default PaymentConfirmation;
