"use client";

import { Phone } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";

export default function TopBar() {
  const settings = useSiteSettings();
  const phoneDigits = settings.announcement_phone.replace(/\D/g, "");
  const waLink = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Bonjour ${settings.store_name}, j'ai besoin d'aide`
  )}`;

  if (!settings.announcement_is_active) return null;

  return (
    <div className="bg-navy text-white">
      <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-4 px-4">
        <p className="truncate text-xs sm:text-sm">
          <span className="font-semibold text-primary">
            {settings.store_name}
          </span>
          <span className="text-white/80">
            {" "}
            : {settings.announcement_text}
          </span>
        </p>
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex shrink-0 items-center gap-1.5 text-xs text-white/80 transition-colors hover:text-primary"
        >
          <Phone className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">
            {settings.announcement_phone}
          </span>
          <span className="sm:hidden">Contact</span>
        </a>
      </div>
    </div>
  );
}
