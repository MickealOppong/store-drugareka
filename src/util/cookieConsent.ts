import { CookieService } from "./util";

export const CONSENT_KEY = "kasoa_cookie_consent_v3";

export type CookieConsent = {
  essential: true;
  performance: boolean;
  marketing: boolean;
};

export const DEFAULT_CONSENT: CookieConsent = {
  essential: true,
  performance: false,
  marketing: false,
};

export const getCookieConsent = (): CookieConsent | null => {
  const stored = CookieService.get(CONSENT_KEY);

  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored);

    if (
      parsed.essential !== true ||
      typeof parsed.performance !== "boolean" ||
      typeof parsed.marketing !== "boolean"
    ) {
      return null;
    }

    return {
      essential: true,
      performance: parsed.performance,
      marketing: parsed.marketing,
    };
  } catch {
    return null;
  }
};

export const saveCookieConsent = (
  consent: CookieConsent
): void => {
  CookieService.set(
    CONSENT_KEY,
    JSON.stringify(consent),
    180
  );
};

export const hasPerformanceConsent = (): boolean =>
  getCookieConsent()?.performance === true;

export const hasMarketingConsent = (): boolean =>
  getCookieConsent()?.marketing === true;