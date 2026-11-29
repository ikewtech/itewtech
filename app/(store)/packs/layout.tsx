import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/packs",
  title: "Packs & Kits STEM",
  description: "Explorez les kits et packs STEM pour Arduino, ESP32, la robotique et l’électronique.",
});

export default function PacksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
