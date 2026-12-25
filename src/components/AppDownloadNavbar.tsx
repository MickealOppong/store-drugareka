import { useTranslation } from "react-i18next";
import "../css/AppDownloadNavbar.css";
import AppDownload from "./AppDownload";

const AppDownloadNavbar = () => {
  const { t } = useTranslation();

  const isAndroid = /Android/i.test(navigator.userAgent);

  const isInstalled =
    window.matchMedia("(display-mode: standalone)").matches ||
    document.referrer.startsWith("android-app://");


  if (!isAndroid || isInstalled) {
    return null;
  }

  return (
    <nav

      style={{ display: 'none' }}
      className="app-download-navbar"
      aria-label={t("appDownload.installAndroid")}
    >
      <div className="app-download-navbar__container">
        <div className="app-download-navbar__brand">
          <img
            src="/icons/pwa-192x192.png"
            alt="Kasoa"
            className="app-download-navbar__logo"
          />

          <div className="app-download-navbar__info">
            <strong>Kasoa.app</strong>
            <span>{t("appDownload.freeApp")}</span>
          </div>
        </div>

        <AppDownload />
      </div>
    </nav>
  );
};

export default AppDownloadNavbar;