import type { Metadata } from "next";
import ContactClient from "@/components/store/ContactClient";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contactez IKEWTECH pour toute question, commande ou demande de support technique. Réponse rapide sur WhatsApp.",
  openGraph: {
    title: "Contact - IKEWTECH",
    description:
      "Contactez IKEWTECH pour toute question, commande ou demande de support technique.",
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
