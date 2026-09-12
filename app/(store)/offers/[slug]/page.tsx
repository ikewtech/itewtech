import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OfferDetailClient from "@/components/store/OfferDetailClient";
import { getOfferBySlug } from "@/lib/store-data";

// ISR: offer detail pages are prerendered and revalidated in the background
// every 30s — no client-side Supabase round-trip after first paint.
export const revalidate = 30;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getOfferBySlug(slug);
  if (data) {
    const desc =
      data.offer.description ||
      `${data.offer.title} — pack exclusif chez IKEWTECH à un prix de gros. Livraison partout au Maroc.`;
    const first = data.products[0];
    return {
      title: `${data.offer.title} — Offre`,
      description: desc,
      openGraph: {
        type: "website",
        title: data.offer.title ?? undefined,
        description: desc,
        images:
          (data.offer.banner_url ?? data.offer.image_url ?? first?.images?.[0])
            ? [data.offer.banner_url ?? data.offer.image_url ?? first?.images?.[0] ?? ""]
            : undefined,
        siteName: "IKEWTECH",
      },
      alternates: {
        canonical: `/offers/${data.offer.slug}`,
      },
    };
  }
  return { title: "Offre" };
}

export default async function OfferDetailPage({ params }: Props) {
  const { slug } = await params;
  const data = await getOfferBySlug(slug);
  if (!data || !data.offer.is_active) notFound();
  return (
    <OfferDetailClient
      offer={data.offer}
      items={data.items}
      products={data.products}
    />
  );
}