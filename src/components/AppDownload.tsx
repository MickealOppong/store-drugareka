import { useTranslation } from "react-i18next";
import "../css/AppDownload.css";

const AppDownload = () => {
  const { t } = useTranslation();

  return (
    <a


      href="/downloads/kasoa.pl.apk"
      download="kasoa.pl.apk"
      className="app-download-link"
      aria-label={t("appDownload.installAndroid")}
      title={t("appDownload.installAndroid")}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3v12m-5-5 5 5 5-5" />
        <path d="M4 16v4h16v-4" />
      </svg>

      <span>{t("appDownload.downloadAndroid")}</span>
    </a>
  );
};

export default AppDownload;