"use client";

import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";

export default function WhatsAppButton() {
  const settings = useSiteSettings();
  const number = settings.whatsapp.replace(/\D/g, "");
  const href = `https://wa.me/${number}?text=${encodeURIComponent(
    "Bonjour IKEWTECH, j'ai besoin d'aide pour une commande."
  )}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Discuter sur WhatsApp"
      className="fixed bottom-5 right-5 z-50 hidden h-14 w-14 place-items-center rounded-full bg-green-500 text-white shadow-lg shadow-green-500/30 lg:grid"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      style={{ willChange: "transform, opacity" }}
    >
      <span className="absolute inset-0 rounded-full bg-green-500 opacity-60">
        <motion.span
          className="absolute inset-0 rounded-full bg-green-500"
          animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      </span>
      <MessageCircle className="relative h-7 w-7" />
    </motion.a>
  );
}
