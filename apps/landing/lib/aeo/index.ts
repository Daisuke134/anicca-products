import { allAlternativeSlugs } from "./alternatives";
import { allModelSlugs } from "./models";
import { allUseSlugs } from "./uses";

export * from "./facts";
export * from "./uses";
export * from "./alternatives";
export * from "./models";

export const AEO_HUBS = ["/uses", "/alternatives", "/models"] as const;

// Single source of truth for sitemap and links. Routes are Next app-router
// pages under app/{uses,alternatives,models}; every slug below has a page.
export function allAeoPaths(): string[] {
  return [
    "/uses",
    ...allUseSlugs().map((slug) => `/uses/${slug}`),
    "/alternatives",
    ...allAlternativeSlugs().map((slug) => `/alternatives/${slug}`),
    "/models",
    ...allModelSlugs().map((slug) => `/models/${slug}`),
  ];
}

export function aeoGoUrl(ct: string): string {
  return `/go/anicca?ct=${encodeURIComponent(ct)}`;
}
