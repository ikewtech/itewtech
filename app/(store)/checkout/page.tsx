import type { Metadata } from "next";
import CheckoutClient from "@/components/store/CheckoutClient";

export const metadata: Metadata = {
  title: "Commander - Paiement à la livraison",
  description:
    "Passez votre commande en toute simplicité. Livraison rapide partout au Maroc et paiement à la livraison.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
