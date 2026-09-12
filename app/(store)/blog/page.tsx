import type { Metadata } from "next";
import BlogIndexClient from "@/components/store/BlogIndexClient";

export const metadata: Metadata = {
  title: "Blog & Tutoriels",
  description:
    "Guides, tutoriels et articles sur l'électronique, Arduino, ESP32, la robotique et l'impression 3D en français.",
  openGraph: {
    title: "Blog & Tutoriels",
    description:
      "Guides, tutoriels et articles sur l'électronique, Arduino, ESP32, la robotique et l'impression 3D.",
  },
};

interface BlogPageProps {
  searchParams: Promise<{ search?: string; category?: string }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const sp = await searchParams;
  return (
    <BlogIndexClient
      initialSearch={sp.search ?? ""}
      initialCategory={sp.category ?? null}
    />
  );
}
