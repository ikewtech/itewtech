import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Packs & Kits STEM",
  description:
    "Kits STEM et packs complets pour apprendre et construire : ESP32, Arduino, capteurs, moteurs et impression 3D.",
  openGraph: {
    title: "Packs & Kits STEM",
    description:
      "Kits STEM et packs complets pour apprendre et construire avec IKEWTECH.",
  },
};

export default function PacksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
