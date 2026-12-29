
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { frontendUrl } from '../features/api/baseUrl';

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  alternateEnglish?: string;
  alternatePolish?: string;
  image?: string;
  noIndex?: boolean;
}

const SITE_NAME = 'kasoa.pl';

const DEFAULT_IMAGE = `${frontendUrl}/og-image.png`;

export default function SEO({
  title,
  description,
  canonical,
  alternateEnglish,
  alternatePolish,
  image = DEFAULT_IMAGE,
  noIndex = false,
}: SEOProps) {
  const { i18n } = useTranslation();

  const language = (
    i18n.resolvedLanguage ||
    i18n.language ||
    'pl'
  ).toLowerCase();

  const isPolish = language.startsWith('pl');
  const lang = isPolish ? 'pl' : 'en';

  const pageTitle = `${title} | ${SITE_NAME}`;

  // Always use the environment-selected frontend domain.
  const currentUrl = canonical
    ? new URL(canonical, `${frontendUrl}/`).toString()
    : `${frontendUrl}/`;

  const englishUrl = alternateEnglish
    ? new URL(alternateEnglish, `${frontendUrl}/`).toString()
    : undefined;

  const polishUrl = alternatePolish
    ? new URL(alternatePolish, `${frontendUrl}/`).toString()
    : undefined;

  return (
    <Helmet>
      <html lang={lang} />

      <title>{pageTitle}</title>

      <meta name="description" content={description} />

      <meta
        name="robots"
        content={
          noIndex
            ? 'noindex, nofollow'
            : 'index, follow, max-image-preview:large'
        }
      />

      <link rel="canonical" href={currentUrl} />

      {englishUrl && (
        <link
          rel="alternate"
          hrefLang="en"
          href={englishUrl}
        />
      )}

      {polishUrl && (
        <link
          rel="alternate"
          hrefLang="pl"
          href={polishUrl}
        />
      )}

      {(englishUrl || polishUrl) && (
        <link
          rel="alternate"
          hrefLang="x-default"
          href={englishUrl || polishUrl}
        />
      )}

      {/* Open Graph */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:url" content={currentUrl} />
      <meta
        property="og:locale"
        content={isPolish ? 'pl_PL' : 'en_US'}
      />
      <meta
        property="og:locale:alternate"
        content={isPolish ? 'en_US' : 'pl_PL'}
      />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Helmet>
  );
}
