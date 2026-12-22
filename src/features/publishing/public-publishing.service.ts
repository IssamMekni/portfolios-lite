import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import * as publicPublishingRepository from "./public.repository";

export function publicPortfolioCacheTag(username: string) {
  return `public-portfolio:${username}`;
}

export async function getPublicPortfolio(username: string) {
  "use cache";
  cacheLife("max");
  cacheTag(publicPortfolioCacheTag(username));

  return publicPublishingRepository.getPublicPublishedPortfolioByUsername(
    username,
  );
}
