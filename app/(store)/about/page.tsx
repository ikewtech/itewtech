import type { Metadata } from "next";
import AboutClient from "@/components/store/AboutClient";

export const metadata: Metadata = {
  title: "À propos",
  description:
    "Découvrez IKEWTECH — votre partenaire de confiance en composants électroniques, robotique et impression 3D au Maroc.",
  openGraph: {
    title: "À propos d'IKEWTECH",
    description:
      "Découvrez IKEWTECH — votre partenaire de confiance en composants électroniques, robotique et impression 3D au Maroc.",
  },
};

export default function AboutPage() {
  return <AboutClient />;
}
