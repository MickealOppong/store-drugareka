import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent
} from "react";
import { Trans, useTranslation } from "react-i18next";
import { FiCheckCircle, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import "../css/VipRegistration.css";
import { useJoinVipMutation } from "../features/api/authApi";

interface VipRegistrationProps {
  open: boolean;
  onClose: () => void;
}

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  termsAccepted: false,
};

const VipRegistration = ({
  open,
  onClose,
}: VipRegistrationProps) => {
  const { t } = useTranslation();

  const dialogRef = useRef<HTMLDialogElement>(null);

  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [joinVip, { isLoading }] = useJoinVipMutation();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    if (isLoading) return;

    setForm(initialForm);
    setSubmitted(false);
    setError(null);

    onClose();
  };

  const handleSubmit = async (
    e: ChangeEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (isLoading || !form.termsAccepted) return;

    setError(null);

    const dataToSend = new FormData();

    dataToSend.append("firstName", form.firstName.trim());
    dataToSend.append("lastName", form.lastName.trim());
    dataToSend.append("email", form.email.trim());
    dataToSend.append(
      "termsAccepted",
      String(form.termsAccepted)
    );

    try {
      await joinVip(dataToSend).unwrap();

      setSubmitted(true);

    } catch (err) {
      const apiError = err as {
        data?: {
          message?: string;
        };
      };

      setError(
        apiError?.data?.message || t("vip.error")
      );
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="vip-registration"
      aria-labelledby="vip-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="vip-registration__card">
        <button
          type="button"
          className="vip-registration__close"
          onClick={handleClose}
          disabled={isLoading}
          aria-label={t("vip.close")}
        >
          <FiX />
        </button>

        <h1 id="vip-dialog-title">Kasoa VIP</h1>

        {submitted ? (
          <div
            className="vip-registration__success"
            role="status"
          >
            <FiCheckCircle
              className="vip-registration__success-icon"
            />

            <h2>{t("vip.success.title")}</h2>

            <p>{t("vip.success.description")}</p>

            <button
              type="button"
              className="vip-registration__submit"
              onClick={handleClose}
            >
              {t("vip.close")}
            </button>
          </div>
        ) : (
          <>
            <h2>{t("vip.headline")}</h2>

            <p className="vip-registration__description">
              {t("vip.description")}
            </p>

            <p className="vip-registration__eligibility">
              {t("vip.eligibility")}
            </p>

            <form onSubmit={handleSubmit}>
              <input
                type="text"
                aria-label={t("vip.first_name")}
                placeholder={t("vip.first_name")}
                autoComplete="given-name"
                value={form.firstName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    firstName: e.target.value,
                  }))
                }
                maxLength={100}
                required
              />

              <input
                type="text"
                aria-label={t("vip.last_name")}
                placeholder={t("vip.last_name")}
                autoComplete="family-name"
                value={form.lastName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    lastName: e.target.value,
                  }))
                }
                maxLength={100}
                required
              />

              <input
                type="email"
                aria-label={t("vip.email")}
                placeholder={t("vip.email")}
                autoComplete="email"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                maxLength={254}
                required
              />

              <label className="vip-registration__terms">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      termsAccepted: e.target.checked,
                    }))
                  }
                  required
                />

                <span>
                  <Trans
                    i18nKey="vip.terms"
                    components={{
                      terms: (
                        <Link
                          to="/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      ),
                      vipTerms: (
                        <Link
                          to="/vip/terms"
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      ),
                    }}
                  />
                </span>
              </label>

              {error && (
                <p
                  className="vip-registration__error"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="vip-registration__submit"
                disabled={isLoading || !form.termsAccepted}
              >
                {isLoading
                  ? t("vip.submitting")
                  : t("vip.submit")}
              </button>
            </form>

            <p className="vip-registration__note">
              {t("vip.note")}
            </p>
          </>
        )}
      </div>
    </dialog>
  );
};

export default VipRegistration;