import {
  GoogleLogin,
  type CredentialResponse,
} from "@react-oauth/google";
import { useEffect, useState, type ChangeEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { FaEye } from "react-icons/fa";
import { FiLock, FiMail } from "react-icons/fi";
import { RiEyeOffFill } from "react-icons/ri";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";

import SEO from "../components/SEO";
import "../css/LoginPage.css";

import {
  useGoogleLinkAndLoginMutation,
  useGoogleLoginMutation,
  useLoginMutation,
} from "../features/api/authApi";

import { useMergeCartMutation } from "../features/api/cartApi";
import { setGuestCartCount } from "../features/slice/cartSlice";
import { loginUser } from "../features/slice/userSlice";

import type { TUserDto } from "../types/TUserDto";

import type { TGoogleAuthResponse } from "../types/TGoogleAuths";
import logoKasoa from "./../assets/logo-kasoa.webp";

const Login = () => {
  const [showText, setShowText] = useState<string>("password");
  const [errorEmail, setErrorEmail] = useState<string>("");
  const [errorPassword, setErrorPassword] = useState<string>("");
  const [fetchError, setFetchError] = useState<string>("");
  const [googleError, setGoogleError] = useState<string>("");

  const [linkCredential, setLinkCredential] = useState<string | null>(null);
  const [completingLogin, setCompletingLogin] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { t } = useTranslation();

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

  const registerUrl = safeRedirect
    ? `/register?redirectTo=${encodeURIComponent(safeRedirect)}`
    : "/register";

  const [login, { isLoading: loginLoading }] =
    useLoginMutation();

  const [googleLogin, { isLoading: googleLoginLoading }] =
    useGoogleLoginMutation();

  const [googleLinkAndLogin, { isLoading: linkingLoading }] =
    useGoogleLinkAndLoginMutation();

  const [mergeCart] = useMergeCartMutation();

  const isLoading =
    loginLoading ||
    googleLoginLoading ||
    linkingLoading ||
    completingLogin;

  const handleEyeClick = (type: string) => {
    setShowText(type === "password" ? "password" : "text");
  };

  const clearErrors = () => {
    setErrorEmail("");
    setErrorPassword("");
    setFetchError("");
    setGoogleError("");
  };

  // Shared successful authentication logic
  const completeLogin = async (user: TUserDto) => {
    setCompletingLogin(true);

    try {
      dispatch(loginUser(user));

      const rawGuestCart = localStorage.getItem("guest_cart");

      if (rawGuestCart) {
        try {
          const guestItemIds: number[] =
            JSON.parse(rawGuestCart);

          if (
            Array.isArray(guestItemIds) &&
            guestItemIds.length > 0
          ) {
            await mergeCart(guestItemIds).unwrap();
          }
        } catch (cartError) {
          console.error(
            "Failed to execute background cart merge operations:",
            cartError
          );
        } finally {
          localStorage.removeItem("guest_cart");
          dispatch(setGuestCartCount(0));
        }
      }

      const userRolesList = user.roles || [];

      if (userRolesList.includes("ROLE_ADMIN")) {
        navigate("/account/admin", { replace: true });
      } else {
        navigate(safeRedirect || "/shop", { replace: true });
      }
    } finally {
      setCompletingLogin(false);
    }
  };

  // Traditional email and password login
  const handleLoginRequest = async (
    e: ChangeEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (isLoading) return;

    clearErrors();

    const formData = new FormData(e.currentTarget);

    const username = formData.get("username") as string;
    const password = formData.get("password") as string;

    try {
      const response = await login({
        username,
        password,
      }).unwrap();

      const { httpStatus, data, message } = response as {
        httpStatus: number;
        data: TUserDto;
        message: string;
      };

      if (httpStatus === 200) {
        await completeLogin(data);
        return;
      }

      if (httpStatus === 401) {
        if (message.toLowerCase().startsWith("username")) {
          setErrorEmail(message);
        } else {
          setErrorPassword(message);
        }
      }
    } catch (error: any) {
      console.error("Authentication lifecycle failure:", error);

      if (error.status === "FETCH_ERROR") {
        setFetchError("NETWORK_ERROR");
      }
    }
  };

  // Google authentication
  const handleGoogleLogin = async (
    credentialResponse: CredentialResponse
  ) => {
    if (isLoading) return;

    clearErrors();

    const credential = credentialResponse.credential;

    if (!credential) {
      setGoogleError(t("LoginPage.google.invalid_credential"));
      return;
    }

    try {
      const response = await googleLogin({
        credential,
      }).unwrap();

      const { httpStatus, data, message } = response as {
        httpStatus: number;
        data: TGoogleAuthResponse;
        message: string;
      };

      if (httpStatus !== 200 || !data) {
        setGoogleError(
          message || t("LoginPage.google.login_error")
        );
        return;
      }

      switch (data.status) {
        case "AUTHENTICATED":
          if (!data.loginResponse) {
            setGoogleError(t("LoginPage.google.login_error"));
            return;
          }

          await completeLogin(data.loginResponse);
          break;

        case "ACCOUNT_LINK_REQUIRED":
          setLinkCredential(credential);
          setShowText("password");
          break;

        default:
          setGoogleError(t("LoginPage.google.login_error"));
      }
    } catch (error: any) {
      if (error.status === "FETCH_ERROR") {
        setFetchError("NETWORK_ERROR");
        return;
      }

      setGoogleError(
        error?.data?.message ||
        t("LoginPage.google.login_error")
      );
    }
  };

  const handleLinkAndLogin = async (e: ChangeEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!linkCredential || isLoading) return;
    clearErrors();
    const password = String(new FormData(e.currentTarget).get("password") || "");
    try {
      const response = await googleLinkAndLogin({
        credential: linkCredential,
        password,
      }).unwrap();
      const { httpStatus, data } = response as {
        httpStatus: number;
        data: TGoogleAuthResponse;
      };
      if (httpStatus === 200 && data?.status === "AUTHENTICATED" && data.loginResponse) {
        setLinkCredential(null);
        await completeLogin(data.loginResponse);
        return;
      }
      setGoogleError(t("LoginPage.google.link_error"));
    } catch (error: any) {
      if (error.status === "FETCH_ERROR") {
        setFetchError("NETWORK_ERROR");
        return;
      }
      setGoogleError(t("LoginPage.google.link_error"));
    }
  };


  const [googleContainer, setGoogleContainer] =
    useState<HTMLDivElement | null>(null);

  const [googleButtonWidth, setGoogleButtonWidth] =
    useState<number>(0);

  useEffect(() => {
    if (!googleContainer) return;

    const updateWidth = () => {
      const width = Math.min(
        Math.floor(googleContainer.clientWidth),
        400
      );

      setGoogleButtonWidth(width);
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);

    observer.observe(googleContainer);

    return () => observer.disconnect();
  }, [googleContainer]);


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

      <div className="login-page">
        <div className="login-card">
          <div className="brand">
            <img
              src={logoKasoa}
              alt=""
              style={{ width: "30px", height: "30px" }}
            />
            <h1>{t("STORE.BRAND_NAME")}</h1>
          </div>

          {linkCredential ? (
            <>
              <h2>{t("LoginPage.google.link_title")}</h2>
              <p>{t("LoginPage.google.link_description")}</p>
              <form onSubmit={handleLinkAndLogin}>
                <div className="register-input-group">
                  <FiLock className="input-icon" />
                  <div className="input-group_div">
                    <label htmlFor="link-password">{t("LoginPage.password.placeholder")}</label>
                    <input id="link-password" name="password" type={showText}
                      autoComplete="current-password" required disabled={isLoading} />
                  </div>
                  <span onClick={() => handleEyeClick(showText === "password" ? "text" : "password")}>
                    {showText === "password" ? <RiEyeOffFill /> : <FaEye />}
                  </span>
                </div>
                {googleError && <span className="error-text" role="alert">{googleError}</span>}
                <button type="submit" className="login-btn" disabled={isLoading}>
                  {t("LoginPage.google.link_submit")}
                </button>
                <button type="button" className="google-cancel-btn" disabled={isLoading}
                  onClick={() => { setLinkCredential(null); setShowText("password"); clearErrors(); }}>
                  {t("LoginPage.google.cancel")}
                </button>
              </form>
              <Link to="/reset" className="reset-password-link">{t("LoginPage.forgot_password_link")}</Link>
            </>
          ) : (
            <>
              <h2>{t("LoginPage.title")}</h2>

              <p>
                {t("DiscoverFeed.real_moments")}{" "}
                {t("DiscoverFeed.real_connections")}
              </p>

              <form onSubmit={handleLoginRequest}>
                {/* EMAIL */}
                <div>
                  <div className="register-input-group">
                    <FiMail className="input-icon" />

                    <div className="input-group_div">
                      <label htmlFor="email">
                        {t("LoginPage.email.placeholder")}
                      </label>

                      <input
                        id="email"
                        type="email"
                        name="username"
                        autoComplete="email"
                        required
                      />
                    </div>
                  </div>

                  {errorEmail && (
                    <span className="error-text">
                      {t("LoginPage.email.email_error")}
                    </span>
                  )}
                </div>

                {/* PASSWORD */}
                <div>
                  <div className="register-input-group">
                    <FiLock className="input-icon" />

                    <div className="input-group_div">
                      <label htmlFor="password">
                        {t("LoginPage.password.placeholder")}
                      </label>

                      <input
                        id="password"
                        type={
                          showText === "password"
                            ? "password"
                            : "text"
                        }
                        name="password"
                        autoComplete="current-password"
                        defaultValue=""
                        required
                      />
                    </div>

                    <span
                      onClick={() => handleEyeClick("password")}
                      style={{
                        display:
                          showText === "text" ? "flex" : "none",
                      }}
                    >
                      <FaEye />
                    </span>

                    <span
                      onClick={() => handleEyeClick("text")}
                      style={{
                        display:
                          showText === "password" ? "flex" : "none",
                      }}
                    >
                      <RiEyeOffFill />
                    </span>
                  </div>

                  {errorPassword && (
                    <span className="error-text">
                      {t("LoginPage.password.password_error")}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="login-btn"
                  disabled={isLoading}
                >
                  {t("LoginPage.submit_btn")}
                </button>
              </form>

              <div className="divider">
                <span>{t("LoginPage.divider_text")}</span>
              </div>
              <div
                ref={setGoogleContainer}
                className="google-login-container"
              >
                {googleButtonWidth > 0 && (
                  <GoogleLogin
                    key={googleButtonWidth}
                    onSuccess={handleGoogleLogin}
                    onError={() => {
                      setGoogleError(t("LoginPage.google.login_error"));
                    }}
                    theme="outline"
                    size="large"
                    shape="rectangular"
                    text="continue_with"
                    logo_alignment="left"
                    width={String(googleButtonWidth)}
                  />
                )}
              </div>



              <p className="google-consent-notice">
                <Trans
                  i18nKey="LoginPage.google.consent_notice"
                  components={{
                    terms: <Link to="/terms" target="_blank" rel="noopener noreferrer" />,
                    privacy: <Link to="/privacy" target="_blank" rel="noopener noreferrer" />,
                  }}
                />
              </p>

              {googleError && (
                <span className="error-text">
                  {googleError}
                </span>
              )}

              <Link
                to="/reset"
                className="reset-password-link"
              >
                {t("LoginPage.forgot_password_link")}
              </Link>

              <div className="signup-link">
                {t("LoginPage.signup_prompt.text")}{" "}
                <Link to={registerUrl}>
                  {t("LoginPage.signup_prompt.link")}
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default Login;