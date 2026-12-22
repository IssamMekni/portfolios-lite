import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTemplate, normalizeTemplateOptions } from "@/features/templates/registry";
import { getPublicPortfolio } from "@/features/publishing/public-publishing.service";
import {
  getPersonJsonLd,
  getPublicPortfolioMetadata,
  serializePublicJsonLd,
} from "@/features/publishing/public-page-metadata";

type PublicPageProps = {
  params: Promise<{ username: string }>;
};

function getSiteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const { username } = await params;
  const portfolio = await getPublicPortfolio(username);
  if (!portfolio) notFound();

  const derived = getPublicPortfolioMetadata(portfolio, getSiteUrl());
  return {
    title: derived.title,
    description: derived.description,
    alternates: { canonical: derived.canonicalUrl },
    openGraph: {
      type: "profile",
      title: derived.title,
      description: derived.description,
      url: derived.canonicalUrl,
      siteName: "Portfolios",
      images: [{ url: derived.imageUrl, width: 1200, height: 630, alt: derived.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: derived.title,
      description: derived.description,
      images: [derived.imageUrl],
    },
  };
}

async function PublicPortfolio({ params }: PublicPageProps) {
  const { username } = await params;
  const portfolio = await getPublicPortfolio(username);
  if (!portfolio) notFound();

  const template = getTemplate(portfolio.templateId);
  const Template = template.Component;
  const jsonLd = serializePublicJsonLd(
    getPersonJsonLd(portfolio, getSiteUrl()),
  );

  return (
    <>
      <script
        dangerouslySetInnerHTML={{ __html: jsonLd }}
        type="application/ld+json"
      />
      <Template
        data={{
          general: portfolio.payload.general,
          projects: portfolio.payload.projects,
        }}
        options={normalizeTemplateOptions(template, portfolio.payload.options)}
      />
    </>
  );
}

export default function PublicPortfolioPage(props: PublicPageProps) {
  return (
    <Suspense
      fallback={
        <main
          aria-label="Loading portfolio"
          className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted"
          role="status"
        >
          Loading portfolio…
        </main>
      }
    >
      <PublicPortfolio params={props.params} />
    </Suspense>
  );
}
