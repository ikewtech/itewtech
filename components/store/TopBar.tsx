"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("212") && digits.length === 12) {
    const n = digits.slice(3);
    return `+212 ${n[0]} ${n.slice(1, 3)} ${n.slice(3, 5)} ${n.slice(5, 7)} ${n.slice(7, 9)}`;
  }
  if (digits.startsWith("0") && digits.length === 10) {
    return `${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  }
  return value;
}

export default function TopBar() {
  const settings = useSiteSettings();
  const message = encodeURIComponent(
    `Bonjour ${settings.store_name}, j'ai besoin d'aide`
  );
  const phoneDigits = settings.announcement_phone.replace(/\D/g, "");
  const waDigits = settings.whatsapp.replace(/\D/g, "");
  const waLink = `https://wa.me/${phoneDigits}?text=${message}`;
  const whatsappLink = `https://wa.me/${waDigits}?text=${message}`;
  const isSameNumber = phoneDigits.slice(-9) === waDigits.slice(-9);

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
        <div className="flex shrink-0 items-center gap-3">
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
          {waDigits && !isSameNumber && (
            <>
              <span className="h-3.5 w-px bg-white/20" aria-hidden="true" />
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex shrink-0 items-center gap-1.5 text-xs text-white/80 transition-colors hover:text-primary"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {formatPhone(settings.whatsapp)}
                </span>
                <span className="sm:hidden">WhatsApp</span>
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
