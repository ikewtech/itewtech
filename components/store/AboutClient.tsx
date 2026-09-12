"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { Cpu, Users, Truck, LifeBuoy } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";
import StoreImage from "./StoreImage";
import type { AboutStat } from "@/types";

const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

const FALLBACK_STATS: AboutStat[] = [
  { value: "10k+", label: "Commandes livrées" },
  { value: "500+", label: "Makers actifs" },
  { value: "30+", label: "Catégories de produits" },
  { value: "24-48h", label: "Livraison partout au Maroc" },
];

const FEATURES = [
  {
    icon: Cpu,
    title: "Composants de qualité",
    desc: "Une sélection rigoureuse de composants électroniques testés et approuvés pour vos projets.",
  },
  {
    icon: Truck,
    title: "Livraison rapide",
    desc: "Livraison partout au Maroc en 24-48h. Paiement à la livraison disponible.",
  },
  {
    icon: Users,
    title: "Communauté maker",
    desc: "Nous accompagnons les étudiants, makers et professionnels dans leurs projets électroniques.",
  },
  {
    icon: LifeBuoy,
    title: "Support technique",
    desc: "Support technique réactif et politique de retour claire pour une expérience sans souci.",
  },
];

export default function AboutClient() {
  const settings = useSiteSettings();
  const mounted = useMounted();

  const title = mounted ? settings.about_title : "À propos d'IKEWTECH";
  const subtitle = mounted
    ? settings.about_subtitle
    : "Votre partenaire en électronique, robotique et impression 3D au Maroc.";
  const content = mounted
    ? settings.about_content
    : "IKEWTECH est un magasin spécialisé en composants électroniques.";
  const stats =
    mounted && settings.about_stats.length > 0
      ? settings.about_stats
      : FALLBACK_STATS;
  const gallery = mounted
    ? settings.about_images.length > 0
      ? settings.about_images
      : settings.about_image
      ? [settings.about_image]
      : []
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav className="mb-8 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">À propos</span>
      </nav>

      {/* ── Hero ─────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(15,23,42,0.06)_1px,transparent_0)] [background-size:24px_24px]" />
        <div className="relative grid grid-cols-1 items-center gap-10 p-6 lg:grid-cols-2 sm:p-10 lg:p-14">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-4 text-lg font-medium text-slate-600">
                {subtitle}
              </p>
            )}
            <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
              {content.split("\n").map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={`${stat.label}-${stat.value}`}
                  className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3"
                >
                  <dd className="text-2xl font-extrabold text-primary">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 text-xs font-medium leading-snug text-muted-foreground">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>

          <div>
            {gallery[0] ? (
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                <StoreImage
                  src={gallery[0]}
                  alt={title}
                  width={960}
                  height={720}
                  fallbackText="Image indisponible"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="grid aspect-[4/3] w-full place-items-center rounded-2xl border border-slate-200 bg-canvas">
                <div className="text-center">
                  <Cpu className="mx-auto h-14 w-14 text-primary" />
                  <p className="mt-3 text-sm font-semibold text-muted-foreground">
                    IKEWTECH
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Gallery ──────────────────────────────────── */}
      {gallery.length > 1 && (
        <section className="mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-950">
                Notre univers
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Boutique, atelier et coulisses de la préparation de vos colis.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((img, i) => (
              <div
                key={`${img}-${i}`}
                className={`group relative overflow-hidden rounded-2xl border border-slate-200 shadow-sm ${
                  i === 0 ? "lg:col-span-2 lg:row-span-1" : ""
                }`}
              >
                <div className="aspect-[4/3] w-full">
                  <StoreImage
                    src={img}
                    alt={`Photo ${i + 1} — ${title}`}
                    width={960}
                    height={720}
                    fallbackText=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Value cards ──────────────────────────────── */}
      <section className="mt-16">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-canvas">
                <feat.icon className="h-6 w-6 text-primary" />
              </span>
              <h3 className="mt-4 text-base font-bold text-slate-950">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}