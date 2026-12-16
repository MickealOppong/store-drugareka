import { useRef, useState, type ChangeEvent } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiLock,
  FiMail,
  FiUser,
} from "react-icons/fi";

import { Link, useLocation, useNavigate } from "react-router-dom";
import "../css/Register.css";
import logoKasoa from "./../assets/logo-kasoa.webp";

import { useTranslation } from "react-i18next";
import SEO from "../components/SEO";
import { useAddUserMutation } from "../features/api/authApi";
import type { TValidationErrors } from "../types/TVallidationErrors";
import { trackEvent } from "../util/analytics";

const Register = () => {
  const registrationStarted = useRef(false);
  const [register] = useAddUserMutation();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo =
    location.state?.redirectTo ||
    new URLSearchParams(location.search).get("redirectTo");

  const safeRedirect =
    typeof redirectTo === "string" &&
      redirectTo.startsWith("/") &&
      !redirectTo.startsWith("//") &&
      !redirectTo.includes("\\") &&
      !/[\u0000-\u001f\u007f]/.test(redirectTo)
      ? redirectTo
      : null;

  const loginUrl = safeRedirect
    ? `/login?redirectTo=${encodeURIComponent(safeRedirect)}`
    : "/login";

  //translation hook
  const { t } = useTranslation();

  //specific error messages
  const [emailError, setEmailError] = useState<string>("");
  const [emailExistError, setEmailExistError] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");
  const [dobError, setDobError] = useState<string>("");
  const [firstNameError, setFirstNameError] = useState<string>("");
  const [lastNameError, setLastNameError] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [fetchError, setFetchError] = useState<string>("");
  const [isTermsAccepted, setIsTermsAccepted] = useState<boolean>(false);

  const handleFirstNameInputFocus = () => {
    setFirstNameError("");
  };

  const handleLastNameInputFocus = () => {
    setLastNameError("");
  };

  const handleDateOfBirthInputFocus = () => {
    setDobError("");
  };

  const handleEmailInputFocus = () => {
    setEmailError("");
    setEmailExistError("");
  };

  const handlePasswordInputFocus = () => {
    setPasswordError("");
  };

  const handleFormSubmit = async (e: ChangeEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const formValues = Object.fromEntries(formData);

    const firstName = formValues.firstName as string;
    const lastName = formValues.lastName as string;
    const dob = new Date(formValues.dob as string);
    const password = formValues.password as string;
    const email = formValues.email as string;


    if (isTermsAccepted) {
      try {
        // 1. .unwrap() forces RTK-Query to throw an error if the HTTP status is not 2xx

        const response = await register({
          firstName,
          lastName,
          dob,
          email,
          password,
          isTermsAccepted,
        }).unwrap();

        // 2. SUCCESS FLOW: Since we unwrapped, we know the backend returned a 2xx success code
        //console.log('Registration Successful:', payload);

        if (response.data === true) {
          // Redirect the user right away
          trackEvent("registration_completed", {
            method: "email",
          });
          navigate(loginUrl, { replace: true });
        }
      } catch (error: any) {
        const { status } = error as {
          status: number | string;
          message: string;
        };

        // Handle Redux Network Level Errors (FETCH_ERROR)
        if (status === "FETCH_ERROR") {
          setFetchError("NETWORK_ERROR");
          return;
        }

        if (status === 500 || status === 401) {
          const errorResponse = error.data as {
            error: string;
            status: number;
            message: string;
          };

          setFetchError(errorResponse.error);
        }

        if (status === 409) {
          const errorResponse = error.data as {
            error: string;
            status: number;
            message: string;
          };

          setEmailExistError(() => errorResponse.error);
        }

        // Handle Client-Side Field Validation Errors (403 Forbidden)
        if (status === 403) {
          const errorData = error as {
            status: number;
            data: {
              message?: TValidationErrors | string;
            };
          };

          const errors = errorData.data?.message;

          if (errors && typeof errors === "object") {
            setEmailError(errors.email);
            setPasswordError(errors.password);
            setFirstNameError(errors.firstName);
            setLastNameError(errors.lastName);
            setDobError(errors.dob);
          } else if (typeof errors === "string") {
            setFetchError(errors);
          }
        }
      }
    } else {
      setMessage("Please accept terms and condition to proceed");
    }
  };

  /*
    {error && (
                <span className="error">
                  {t("RegisterPage.fields.email.email_taken")}
                </span>
              )}
  */

  return (
    <>
      <SEO
        title="Kasoa.pl – Kupuj i sprzedawaj z drugiej ręki. Kup teraz, zapłać później."
        description="Masz przedmioty, których już nie potrzebujesz — używane lub nowe, pozostające w dobrym stanie? Kupuj i sprzedawaj odzież damską i męską, elektronikę, części samochodowe,meble, produkty dla dzieci, dom i ogród oraz wiele więcej."
        canonical="https://kasoa.pl/"
      />
      {fetchError && (
        <div className="fetch_error">
          <h2>{t("DiscoverFeed.NETWORK_ERROR")}</h2>
        </div>
      )}

      <div className="register-page">
        <div className="register-card">
          {/* BRAND */}
          <div className="brand">
            <img
              src={logoKasoa}
              alt=""
              style={{ width: "30px", height: "30px" }}
            />
            <h1>{t("STORE.BRAND_NAME")}</h1>
          </div>

          {/* HEADER */}
          <div className="register-heading">
            <h2>{t("REGISTER_PAGE.TITLE")}</h2>
            <p>{t("REGISTER_PAGE.SUBTITLE")}</p>
          </div>

          <form onSubmit={handleFormSubmit} onFocusCapture={() => {
            if (!registrationStarted.current) {
              registrationStarted.current = true;
              trackEvent("registration_started");
            }
          }}>
            <div className="register-form-row">
              {/* FIRST NAME */}
              <div>
                <div className="register-input-group">
                  <FiUser className="input-icon" />
                  <div className="input-group_div">
                    <label htmlFor="firstName">
                      {t("RegisterPage.fields.firstName.placeholder")}
                    </label>
                    <input
                      className="register-input"
                      type="text"
                      name="firstName"
                      autoComplete="given-name"
                      onFocus={handleFirstNameInputFocus}
                      required
                    />
                  </div>
                </div>
                {firstNameError && (
                  <span className="error">
                    {t("RegisterPage.fields.firstName.firstname_error")}
                  </span>
                )}
              </div>

              {/* LAST NAME */}
              <div>
                <div className="register-input-group">
                  <FiUser className="input-icon" />
                  <div className="input-group_div">
                    <label htmlFor="lastName">
                      {t("RegisterPage.fields.lastName.placeholder")}
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      autoComplete="family-name"
                      onFocus={handleLastNameInputFocus}
                      required
                    />
                  </div>
                </div>
                {lastNameError && (
                  <span className="error">
                    {t("RegisterPage.fields.lastName.lastname_error")}
                  </span>
                )}
              </div>
            </div>

            {/* DATE OF BIRTH */}
            <div>
              <div className="register-input-group">
                <FiCalendar className="input-icon" />
                <div className="input-group_div">
                  <label htmlFor="dob">
                    {t("RegisterPage.fields.Other.date_of_birth")}
                  </label>
                  <input
                    type="date"
                    name="dob"
                    id="dob"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    onFocus={handleDateOfBirthInputFocus}
                    required
                  />
                </div>
              </div>
              {dobError && (
                <span className="error">
                  {t("RegisterPage.fields.dob_error")}
                </span>
              )}
            </div>

            {/* EMAIL */}
            <div>
              <div className="register-input-group">
                <FiMail className="input-icon" />
                <div className="input-group_div">
                  <label htmlFor="email">
                    {t("RegisterPage.fields.email.placeholder")}
                  </label>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    onFocus={handleEmailInputFocus}
                    required
                  />
                </div>
              </div>

              {emailError && (
                <span className="error">
                  {t("RegisterPage.fields.email.email_error")}
                </span>
              )}
              {emailExistError && (
                <span className="error">
                  {t("RegisterPage.fields.email.email_taken")}
                </span>
              )}
            </div>

            {/* PASSWORD */}
            <div>
              <div className="register-input-group">
                <FiLock className="input-icon" />
                <div className="input-group_div">
                  <label htmlFor="password">
                    {t("RegisterPage.fields.password.placeholder")}
                  </label>
                  <input
                    type="password"
                    name="password"
                    autoComplete="new-password"
                    onFocus={handlePasswordInputFocus}
                    required
                    defaultValue={""}
                  />
                </div>
              </div>
              {passwordError && (
                <span className="error">
                  {t("RegisterPage.fields.password.password_error")}
                </span>
              )}
            </div>

            {/* TERMS & PRIVACY */}
            <label className="terms">
              <input
                type="checkbox"
                required
                name="agreeToTerms"
                onChange={(e) => setIsTermsAccepted(e.target.checked)}
              />
              <span>
                {t("RegisterPage.fields.terms_and_privacy.link")}{" "}
                <Link
                  to="/terms"
                  className="legal-link"
                  target="_blank"
                >
                  {t("RegisterPage.fields.terms_and_privacy.terms")}{" "}
                </Link>{" "}
                {t("RegisterPage.fields.terms_and_privacy.and")}{" "}
                <Link
                  to="/privacy"
                  className="legal-link"
                  target="_blank"
                >
                  {t(
                    "RegisterPage.fields.terms_and_privacy.privacy_policy",
                  )}{" "}
                </Link>
                {t("RegisterPage.fields.terms_and_privacy.brand_name")}
              </span>
            </label>
            {message && <span className="error">{message}</span>}

            {/* SUBMIT */}
            <button
              type="submit"
              className="register-btn"
            >
              {t("RegisterPage.fields.submit_btn")}
              <FiArrowRight />
            </button>
          </form>

          {/* LOGIN */}
          <div className="login-link">
            <span>{t("RegisterPage.fields.login_prompt.text")}</span>
            <Link to={loginUrl}>
              {" "}
              {t("RegisterPage.fields.login_prompt.link")}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;
