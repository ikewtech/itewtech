"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import SpecialDealCard from "@/components/store/SpecialDealCard";
import type { SpecialDealData } from "@/lib/store-data";

export default function HomeOffersAndProducts({
  deals,
  children,
}: {
  deals: SpecialDealData[];
  children: ReactNode;
}) {
  const stackRef = useRef<HTMLDivElement>(null);
  const productsRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ cards: 0, showLink: false });
  const cards = deals.length ? deals.slice(0, 3) : [null];

  useLayoutEffect(() => {
    const stack = stackRef.current;
    const products = productsRef.current;
    if (!stack || !products) return;

    const cardElements = Array.from(stack.querySelectorAll("[data-offer-card]"));
    const link = stack.querySelector("[data-offers-link]");
    const measure = () => {
      const style = getComputedStyle(stack);
      if (style.position !== "absolute") return;

      const available = products.getBoundingClientRect().height;
      const gap = parseFloat(style.rowGap);
      const linkHeight = link?.getBoundingClientRect().height ?? 0;
      let used = 0;
      let count = 0;
      let showLink = !!link && linkHeight <= available;

      // Test every prefix. All cards together may fit once the link is removed.
      cardElements.forEach((card, index) => {
        used += card.getBoundingClientRect().height + (index ? gap : 0);
        const needsLink = index + 1 < deals.length;
        if (used + (needsLink ? gap + linkHeight : 0) <= available) {
          count = index + 1;
          showLink = needsLink;
        }
      });

      setFit((previous) =>
        previous.cards === count && previous.showLink === showLink
          ? previous
          : { cards: count, showLink }
      );
    };

    const observer = new ResizeObserver(measure);
    for (const element of [stack, products, ...cardElements, link]) {
      if (element) observer.observe(element);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [deals]);

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-4">
      <div className="relative min-w-0 lg:overflow-hidden">
        <div
          ref={stackRef}
          className="flex flex-col gap-5 lg:absolute lg:gap-3 lg:inset-x-0 lg:top-0"
        >
          {cards.map((deal, index) => (
            <div
              key={deal?.id ?? "empty"}
              data-offer-card
              className={[
                index > 0 ? "hidden lg:block" : "",
                index >= fit.cards ? "lg:invisible lg:order-last" : "",
              ].join(" ")}
            >
              <SpecialDealCard deal={deal} />
            </div>
          ))}
          {deals.length > 0 && (
            <Link
              href="/offers"
              data-offers-link
              className={`rounded-full border border-border bg-white px-4 py-2.5 text-center text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary ${fit.showLink ? "" : "lg:invisible lg:order-last"}`}
            >
              Voir toutes les offres
            </Link>
          )}
        </div>
      </div>
      <div ref={productsRef} className="min-w-0 self-start lg:col-span-3">
        {children}
      </div>
    </section>
  );
}
