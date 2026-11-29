import { pageMetadata } from "@/lib/seo";
import AboutClient from "@/components/store/AboutClient";

export const metadata = pageMetadata({
  path: "/about",
  title: "À propos",
  description: "Découvrez IKEWTECH, votre magasin de composants électroniques, de robotique et d’impression 3D à Kénitra.",
});

export default function AboutPage() {
  return <AboutClient />;
}
