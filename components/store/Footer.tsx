"use client";

import {
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  Cpu,
  ThumbsUp,
  Camera,
  Briefcase,
  AtSign,
  Play,
} from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";

const COMPANY_LINKS = [
  { label: "Notre Histoire", href: "/about" },
  { label: "Magasin", href: "/products" },
  { label: "Blog", href: "/blog" },
];

const SERVICE_LINKS = [
  { label: "Suivi de commande", href: "/products" },
  { label: "Garanties", href: "/contact" },
  
];

export default function Footer() {
  const settings = useSiteSettings();
  const waNumber = settings.whatsapp.replace(/\D/g, "");
  const logoUrl = settings.site_logo_url;
  const tagline = settings.brand_tagline;

  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={settings.store_name}
                className="h-9 w-auto object-contain"
              />
            ) : (
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/5 text-primary">
                <Cpu className="h-5 w-5" />
              </span>
            )}
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-bold text-xl tracking-tight text-white">
                {settings.store_name}
              </span>
              {tagline && (
                <span className="text-[10px] font-semibold text-sky-400 uppercase tracking-widest">
                  {tagline}
                </span>
              )}
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed" style={{ color: "#768B9E" }}>
            Votre partenaire technologique au Maroc. Électronique, robotique et
            automation pour makers, étudiants et professionnels.
          </p>
          <div className="mt-5 flex gap-3">
            {[
              { label: "Facebook", url: settings.facebook_url, Icon: ThumbsUp },
              { label: "Instagram", url: settings.instagram_url, Icon: Camera },
              { label: "LinkedIn", url: settings.linkedin_url, Icon: Briefcase },
              { label: "Twitter", url: settings.twitter_url, Icon: AtSign },
              { label: "YouTube", url: settings.youtube_url, Icon: Play },
            ].map(
              ({ label, url, Icon }) =>
                url && (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-white/70 transition-colors hover:bg-primary hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Informations
          </h3>
          <ul className="mt-4 space-y-2.5">
            {COMPANY_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="text-sm transition-colors hover:text-primary"
                  style={{ color: "#768B9E" }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Service Client
          </h3>
          <ul className="mt-4 space-y-2.5">
            {SERVICE_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className="text-sm transition-colors hover:text-primary"
                  style={{ color: "#768B9E" }}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Contact Direct
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm" style={{ color: "#768B9E" }}>
            <li>
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 transition-colors hover:text-primary"
              >
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                {settings.email}
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 transition-colors hover:text-primary"
              >
                <MessageCircle className="h-4 w-4 shrink-0 text-primary" />
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href={`tel:${settings.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-2.5 transition-colors hover:text-primary"
              >
                <Phone className="h-4 w-4 shrink-0 text-primary" />
                {settings.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              {settings.address}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row" style={{ color: "#768B9E" }}>
          <p>
            © {new Date().getFullYear()} {settings.store_name} — Tous droits
            réservés
          </p>
          <p>{settings.address} · Paiement à la livraison</p>
        </div>
      </div>
    </footer>
  );
}
