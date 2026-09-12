"use client";

import { useState } from "react";
import {
  CheckCircle2,
  MapPin,
  Phone,
  User,
  Mail,
  Building2,
  StickyNote,
  MessageCircle,
  ShoppingCart,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useCart, type CartLine } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import { formatMAD } from "@/lib/utils";
import { placeOrderAction } from "@/app/(store)/checkout/actions";

// Shipping rules mirror the server-side `place_order` RPC
// (supabase/014_security_fixes.sql): the flat fee applies unless free
// shipping is enabled AND the configured threshold is met. The threshold is
// read dynamically from site_settings — never hardcoded.
const FLAT_SHIPPING_FEE = 30;

interface FormState {
  name: string;
  phone: string;
  city: string;
  address: string;
  email: string;
  ice: string;
  notes: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  phone: "",
  city: "",
  address: "",
  email: "",
  ice: "",
  notes: "",
};

export default function CheckoutClient() {
  const { lines, subtotal, clear, isHydrated } = useCart();
  const settings = useSiteSettings();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    items: CartLine[];
    totalAmount: number;
  } | null>(null);

  // Mirrors the server's shipping logic: free shipping requires the feature to
  // be enabled AND the basket to reach the configured threshold (site_settings).
  const freeShippingEnabled =
    settings.free_shipping_enabled &&
    settings.free_shipping_threshold > 0;
  const shippingFee =
    lines.length === 0
      ? 0
      : freeShippingEnabled &&
        subtotal >= settings.free_shipping_threshold
      ? 0
      : FLAT_SHIPPING_FEE;
  const total = subtotal + shippingFee;

  const update =
    (key: keyof FormState) =>
    (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
      if (errors[key]) {
        setErrors((prev) => ({ ...prev, [key]: undefined }));
      }
    };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) next.name = "Le nom est requis";
    if (!form.phone.trim()) next.phone = "Le téléphone est requis";
    if (!form.city.trim()) next.city = "Veuillez entrer votre ville";
    if (!form.address.trim()) next.address = "L'adresse est requise";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError(null);

    let result;
    try {
      result = await placeOrderAction({
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        city: form.city,
        address: form.address.trim(),
        email: form.email.trim() || null,
        ice: form.ice.trim() || null,
        items: lines.map((l) =>
          l.lineType === "offer" && l.offerId
            ? { offer_id: l.offerId, quantity: l.quantity }
            : { product_id: l.id, quantity: l.quantity }
        ),
      });
    } catch {
      // The action already returns { ok:false } on failures, but guard against
      // an unexpected throw so the user still gets a clear message.
      setSubmitError(
        "Impossible d'enregistrer la commande. Vérifiez votre connexion et réessayez."
      );
      setSubmitting(false);
      return;
    }

    if (!result.ok) {
      // Keep the cart intact on failure — nothing was ordered.
      setSubmitError(result.error);
      setSubmitting(false);
      return;
    }

    const snapshot = [...lines];
    clear();
    setPlacedOrder({
      orderNumber: result.order_number,
      items: snapshot,
      totalAmount: result.total_amount,
    });
    setSubmitting(false);
  };

  if (placedOrder) {
    return (
      <ConfirmationView
        order={placedOrder}
        form={form}
        total={placedOrder.totalAmount}
      />
    );
  }

  if (lines.length === 0) {
    if (!isHydrated) {
      // Cart is being loaded from localStorage — don't declare it empty yet.
      return (
        <div className="mx-auto max-w-2xl px-4 py-24 text-center">
          <p className="text-muted-foreground">Chargement du panier...</p>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-canvas">
          <ShoppingCart className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="mt-6 text-2xl font-extrabold text-foreground">
          Votre panier est vide
        </h1>
        <p className="mt-2 text-muted-foreground">
          Ajoutez des produits avant de passer la commande.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-white hover:bg-navy"
        >
          Continuer mes achats
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">Commande</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Paiement à la livraison — aucune inscription requise.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5"
      >
        <div className="lg:col-span-3">
          <div className="rounded-xl border border-border bg-white p-5">
            <h2 className="text-base font-bold text-foreground">
              Coordonnées du client
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Nom & Prénom"
                required
                icon={<User className="h-4 w-4" />}
              >
                <input
                  type="text"
                  value={form.name}
                  onChange={update("name")}
                  placeholder="Ex : Ahmed Alaoui"
                  className="input-base"
                />
                {errors.name && <ErrorText>{errors.name}</ErrorText>}
              </Field>

              <Field
                label="Téléphone"
                required
                icon={<Phone className="h-4 w-4" />}
              >
                <input
                  type="tel"
                  value={form.phone}
                  onChange={update("phone")}
                  placeholder="06 XX XX XX XX"
                  className="input-base"
                />
                {errors.phone && <ErrorText>{errors.phone}</ErrorText>}
              </Field>

              <Field label="Ville" required icon={<MapPin className="h-4 w-4" />}>
                <input
                  type="text"
                  value={form.city}
                  onChange={update("city")}
                  placeholder="Ex : Casablanca, Rabat..."
                  className="input-base"
                />
                {errors.city && <ErrorText>{errors.city}</ErrorText>}
              </Field>

              <Field label="Adresse de livraison" required>
                <input
                  type="text"
                  value={form.address}
                  onChange={update("address")}
                  placeholder="N°, rue, quartier..."
                  className="input-base"
                />
                {errors.address && <ErrorText>{errors.address}</ErrorText>}
              </Field>

              <Field label="Email" icon={<Mail className="h-4 w-4" />}>
                <input
                  type="email"
                  value={form.email}
                  onChange={update("email")}
                  placeholder="optionnel"
                  className="input-base"
                />
              </Field>

              <Field
                label="Numéro ICE"
                icon={<Building2 className="h-4 w-4" />}
              >
                <input
                  type="text"
                  value={form.ice}
                  onChange={update("ice")}
                  placeholder="optionnel (facturation pro)"
                  className="input-base"
                />
              </Field>

              <div className="sm:col-span-2">
                <Field
                  label="Notes / Instructions"
                  icon={<StickyNote className="h-4 w-4" />}
                >
                  <textarea
                    value={form.notes}
                    onChange={update("notes")}
                    rows={2}
                    placeholder="optionnel"
                    className="input-base resize-none"
                  />
                </Field>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="sticky top-24 rounded-xl border border-border bg-white p-5">
            <h2 className="text-base font-bold text-foreground">
              Récapitulatif
            </h2>

            <ul className="mt-4 divide-y divide-border">
              {lines.map((line) => (
                <li
                  key={line.id}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-sm font-medium text-foreground">
                      {line.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Qté : {line.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-foreground">
                    {formatMAD(line.price * line.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <Row label="Sous-total" value={formatMAD(subtotal)} />
              <Row
                label="Livraison"
                value={
                  shippingFee === 0 ? "Gratuite" : formatMAD(shippingFee)
                }
                highlight={shippingFee === 0}
              />
              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-bold text-foreground">Total</span>
                <span className="text-xl font-extrabold text-primary">
                  {formatMAD(total)}
                </span>
              </div>
            </div>

            {shippingFee > 0 && freeShippingEnabled && (
              <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-xs text-muted-foreground">
                Livraison gratuite dès{" "}
                <strong className="text-primary">
                  {formatMAD(settings.free_shipping_threshold)}
                </strong>
              </p>
            )}

            {submitError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:bg-muted"
            >
              {submitting ? "Traitement..." : "Confirmer la commande"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Paiement à la livraison (COD)
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

function Row({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`font-semibold ${
          highlight ? "text-green-600" : "text-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Field({
  label,
  required,
  icon,
  children,
}: {
  label: string;
  required?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
        {icon}
        {label}
        {required && <span className="text-destructive">*</span>}
      </span>
      {children}
    </label>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 text-xs text-destructive">{children}</p>;
}

function ConfirmationView({
  order,
  form,
  total,
}: {
  order: { orderNumber: string; items: CartLine[] };
  form: FormState;
  total: number;
}) {
  const settings = useSiteSettings();
  const message = [
    `Bonjour IKEWTECH, je souhaite confirmer ma commande ${order.orderNumber}.`,
    `Nom: ${form.name}`,
    `Téléphone: ${form.phone}`,
    `Ville: ${form.city}`,
    `Adresse: ${form.address}`,
    form.email ? `Email: ${form.email}` : null,
    `Produits:`,
    ...order.items.map((l) => `• ${l.title} x${l.quantity}`),
    `Total: ${formatMAD(total)} DH`,
  ]
    .filter((line): line is string => line !== null)
    .map((line) => encodeURIComponent(line))
    .join("%0A");

  const whatsappHref = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}?text=${message}`;

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-green-100">
        <CheckCircle2 className="h-10 w-10 text-green-600" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold text-foreground sm:text-3xl">
        Commande enregistrée !
      </h1>
      <p className="mt-2 text-muted-foreground">
        Votre commande a bien été prise en compte.
      </p>
      <div className="mt-6 rounded-xl border border-border bg-white p-5">
        <p className="text-sm text-muted-foreground">Numéro de commande</p>
        <p className="mt-1 text-3xl font-extrabold text-primary">
          {order.orderNumber}
        </p>
      </div>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-green-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-600"
      >
        <MessageCircle className="h-4 w-4" />
        Finaliser sur WhatsApp
      </a>
      <Link
        href="/"
        className="mt-3 inline-block text-sm text-muted-foreground hover:text-primary"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
