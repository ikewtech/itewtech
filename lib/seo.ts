import type { Metadata } from "next";
import type { SpecialOffer } from "@/types";

export const siteName = "IKEWTECH";
export const siteTitle = "IKEWTECH — Électronique, robotique et domotique au Maroc";
export const siteDescription =
  "Composants électroniques, cartes Arduino et ESP32, capteurs, moteurs et impression 3D à Kénitra. Livraison partout au Maroc.";
export const metadataBase = new URL(
  new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://ikewtech.com").origin
);

export function absoluteUrl(path: string) {
  return new URL(path, metadataBase).href;
}

export function detailPath(section: "products" | "categories" | "offers" | "blog", slug: string) {
  return `/${section}/${encodeURIComponent(slug)}`;
}

export function seoText(value?: string | null) {
  return value?.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim() || undefined;
}

export function seoImage(value?: string | null) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value, metadataBase);
    return ["https:", "http:"].includes(url.protocol) &&
      url.pathname !== "/placeholder.png" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export const noIndex = { index: false, follow: false };

export function pageMetadata({
  path,
  title,
  description,
  image,
  article,
}: {
  path: string;
  title: string;
  description: string;
  image?: string | null;
  article?: { author?: string | null; publishedAt?: string };
}): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = title === siteTitle ? title : `${title} | ${siteName}`;
  const socialImage = seoImage(image);
  const images = socialImage
    ? [{ url: socialImage, alt: title }]
    : [{ url: absoluteUrl("/og-image.png"), width: 1200, height: 630, alt: siteName }];
  const social = { title: socialTitle, description, images };
  return {
    title: title === siteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...social,
      url,
      siteName,
      locale: "fr_MA",
      ...(article
        ? {
            type: "article",
            publishedTime: article.publishedAt,
            authors: article.author ? [article.author] : undefined,
          }
        : { type: "website" }),
    },
    twitter: { card: "summary_large_image", ...social },
    authors: article?.author ? [{ name: article.author }] : undefined,
  };
}

export function pageNumber(value?: string) {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export function paginatedPath(path: string, page: number) {
  return page > 1 ? `${path}?page=${page}` : path;
}

export function isCurrentOffer(
  offer: Pick<SpecialOffer, "is_active" | "start_time" | "end_time">,
  now = Date.now()
) {
  return offer.is_active &&
    (!offer.start_time || Date.parse(offer.start_time) <= now) &&
    Date.parse(offer.end_time) > now;
}

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Accueil", path: "/" }, ...items].map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}
