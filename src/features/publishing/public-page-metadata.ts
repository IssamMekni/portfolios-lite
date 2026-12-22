import type { PublishedPortfolio } from "./publishing.schema";

export function getPublicPortfolioUrl(siteUrl: string, username: string) {
  const base = new URL(siteUrl);
  return new URL(`/${encodeURIComponent(username)}`, base.origin).toString();
}

export function getPublicPortfolioMetadata(
  portfolio: PublishedPortfolio,
  siteUrl: string,
) {
  const canonicalUrl = getPublicPortfolioUrl(siteUrl, portfolio.username);
  const title = `${portfolio.payload.general.name} — ${portfolio.payload.general.headline}`;
  const description =
    portfolio.payload.general.about.slice(0, 160) ||
    portfolio.payload.general.headline;
  const imageUrl = `${canonicalUrl}/opengraph-image`;

  return {
    title,
    description,
    canonicalUrl,
    imageUrl,
  };
}

export function getPersonJsonLd(
  portfolio: PublishedPortfolio,
  siteUrl: string,
) {
  const { general } = portfolio.payload;
  const canonicalUrl = getPublicPortfolioUrl(siteUrl, portfolio.username);

  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: general.name,
    jobTitle: general.headline,
    description: general.about,
    url: canonicalUrl,
    ...(general.avatarUrl ? { image: general.avatarUrl } : {}),
    ...(general.contactEmail ? { email: `mailto:${general.contactEmail}` } : {}),
    ...(general.location
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: general.location,
          },
        }
      : {}),
    sameAs: general.links.map((link) => link.url),
  };
}

export function serializePublicJsonLd(value: ReturnType<typeof getPersonJsonLd>) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
