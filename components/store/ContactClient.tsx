"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, MessageCircle, Send } from "lucide-react";
import { useSiteSettings } from "@/lib/site-settings-context";

const emptySubscribe = () => () => {};
function useMounted() {
  return useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export default function ContactClient() {
  const settings = useSiteSettings();
  const mounted = useMounted();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const phoneNum = mounted ? settings.phone : "+212 6 00 00 00 00";
  const emailAddr = mounted ? settings.email : "contact@ikewtech.ma";
  const address = mounted ? settings.address : "Kénitra, Maroc";
  const whatsapp = mounted ? settings.whatsapp : "212600000000";
  const storeName = mounted ? settings.store_name : "IKEWTECH";

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const text = [
      `Bonjour ${storeName},`,
      name ? `Nom: ${name}` : null,
      phone ? `Téléphone: ${phone}` : null,
      "",
      message,
    ]
      .filter((l): l is string => l !== null)
      .join("\n");
    const url = `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">Contact</span>
      </nav>

      <h1 className="text-3xl font-extrabold text-foreground">Contactez-nous</h1>
      <p className="mt-2 text-muted-foreground">
        Une question, un devis ou un besoin de support technique ? Répondez
        rapidement sur WhatsApp ou remplissez le formulaire ci-dessous.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Contact info cards */}
        <div className="space-y-4">
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-xl border border-border bg-white p-5 transition-colors hover:border-green-500 hover:bg-green-50"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-green-100 text-green-600">
              <MessageCircle className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">WhatsApp</p>
              <p className="text-sm text-muted-foreground">
                Réponse rapide — cliquez pour discuter
              </p>
            </div>
          </a>

          <a
            href={`tel:${phoneNum.replace(/\s/g, "")}`}
            className="flex items-center gap-4 rounded-xl border border-border bg-white p-5 transition-colors hover:border-primary hover:bg-canvas"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-canvas text-primary">
              <Phone className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">Téléphone</p>
              <p className="text-sm text-muted-foreground">{phoneNum}</p>
            </div>
          </a>

          <a
            href={`mailto:${emailAddr}`}
            className="flex items-center gap-4 rounded-xl border border-border bg-white p-5 transition-colors hover:border-primary hover:bg-canvas"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-canvas text-primary">
              <Mail className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">Email</p>
              <p className="text-sm text-muted-foreground">{emailAddr}</p>
            </div>
          </a>

          <div className="flex items-center gap-4 rounded-xl border border-border bg-white p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-canvas text-primary">
              <MapPin className="h-6 w-6" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">Adresse</p>
              <p className="text-sm text-muted-foreground">{address}</p>
            </div>
          </div>
        </div>

        {/* Contact form → sends via WhatsApp */}
        <form
          onSubmit={handleSendWhatsApp}
          className="rounded-xl border border-border bg-white p-6"
        >
          <h2 className="text-lg font-bold text-foreground">
            Envoyez-nous un message
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Le formulaire ouvre directement une conversation WhatsApp.
          </p>

          <div className="mt-5 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-foreground">
                Nom
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Votre nom"
                className="block w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-foreground">
                Téléphone
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="06 XX XX XX XX"
                className="block w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-foreground">
                Message
              </span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
                placeholder="Décrivez votre demande..."
                className="block w-full resize-none rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </label>
          </div>

          <button
            type="submit"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-green-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-600"
          >
            <Send className="h-4 w-4" />
            Envoyer via WhatsApp
          </button>
        </form>
      </div>
    </div>
  );
}
