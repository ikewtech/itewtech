import { pageMetadata } from "@/lib/seo";
import ContactClient from "@/components/store/ContactClient";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact",
  description: "Contactez IKEWTECH pour vos commandes, vos questions sur les produits et le support technique.",
});

export default function ContactPage() {
  return <ContactClient />;
}
