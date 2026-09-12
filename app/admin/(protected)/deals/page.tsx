"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Loader2,
  PackagePlus,
  X,
} from "lucide-react";
import { fetchAllOffers, fetchProducts } from "@/lib/supabase";
import { formatMAD, cn } from "@/lib/utils";
import {
  AdminCard,
  PageHeader,
  PrimaryButton,
  CharcoalButton,
  GhostButton,
  Field,
  Modal,
  inputCls,
} from "@/components/admin/ui";
import type { OfferItem, Product, SpecialOffer } from "@/types";
import {
  adminCreateOfferAction,
  adminUpdateOfferAction,
  adminDeleteOfferAction,
} from "./actions";
import { adminUploadImageAction } from "../actions";

interface OfferWithProduct extends SpecialOffer {
  product?: Product | null;
}

interface ItemRow {
  product_id: string;
}

interface FormState {
  title: string;
  slug: string;
  description: string;
  items: ItemRow[];
  bundle_price: string;
  original_price: string;
  total_stock: string;
  sold_count: string;
  end_time: string;
  is_active: boolean;
  banner_url: string;
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  description: "",
  items: [],
  bundle_price: "",
  original_price: "",
  total_stock: "0",
  sold_count: "0",
  end_time: "",
  is_active: true,
  banner_url: "",
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toDateTimeLocal = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export default function AdminDeals() {
  const [offers, setOffers] = useState<OfferWithProduct[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [uploading, setUploading] = useState(false);

  const productMap = useMemo(() => {
    const map: Record<string, Product> = {};
    for (const p of products) map[p.id] = p;
    return map;
  }, [products]);

  const load = async () => {
    try {
      const [o, p] = await Promise.all([fetchAllOffers(), fetchProducts()]);
      setOffers(o as OfferWithProduct[]);
      setProducts(p as Product[]);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const o = await fetchAllOffers();
        const p = await fetchProducts();
        if (ignore) return;
        setOffers(o as OfferWithProduct[]);
        setProducts(p as Product[]);
      } catch {
        // ignore
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (offer: OfferWithProduct) => {
    setEditingId(offer.id);
    const items: ItemRow[] =
      offer.items && offer.items.length
        ? offer.items.map((i) => ({ product_id: i.product_id }))
        : offer.product_id
          ? [{ product_id: offer.product_id }]
          : [];
    setForm({
      title: offer.title ?? offer.product?.title ?? "",
      slug: offer.slug ?? "",
      description: offer.description ?? "",
      items,
      bundle_price: String(offer.bundle_price ?? offer.discount_price ?? ""),
      original_price: String(offer.original_price ?? ""),
      total_stock: String(offer.total_stock),
      sold_count: String(offer.sold_count),
      end_time: offer.end_time ? toDateTimeLocal(offer.end_time) : "",
      is_active: offer.is_active,
      banner_url: offer.banner_url ?? offer.image_url ?? "",
    });
    setModalOpen(true);
  };

  const set = (patch: React.SetStateAction<Partial<FormState>>) =>
    setForm((prev) => ({
      ...prev,
      ...(typeof patch === "function" ? patch(prev) : patch),
    }));

  const computeOriginal = (rows: ItemRow[]) =>
    rows.reduce((sum, row) => {
      const p = productMap[row.product_id];
      return sum + (p ? Number(p.price) : 0);
    }, 0);

  const addRow = () =>
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { product_id: "" }],
    }));

  const updateRow = (index: number, patch: Partial<ItemRow>) => {
    setForm((prev) => {
      const next = prev.items.map((row, i) =>
        i === index ? { ...row, ...patch } : row
      );
      return {
        ...prev,
        items: next,
        original_price: String(computeOriginal(next) || ""),
      };
    });
  };

  const removeRow = (index: number) => {
    setForm((prev) => {
      const next = prev.items.filter((_, i) => i !== index);
      return {
        ...prev,
        items: next,
        original_price: String(computeOriginal(next) || ""),
      };
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { url } = await adminUploadImageAction("offers", formData);
      set({ banner_url: url });
    } catch {
      // ignore
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const items: OfferItem[] = form.items
      .filter((row) => row.product_id)
      .map((row) => ({
        product_id: row.product_id,
        quantity: 1,
      }));
    if (items.length === 0) {
      alert("Ajoutez au moins un produit à l'offre.");
      return;
    }
    const payload = {
      title: form.title,
      slug: slugify(form.slug || form.title),
      description: form.description || null,
      items,
      bundle_price: Number(form.bundle_price) || 0,
      original_price: Number(form.original_price || computeOriginal(form.items)) || 0,
      total_stock: Number(form.total_stock) || 0,
      sold_count: Number(form.sold_count) || 0,
      end_time: new Date(form.end_time).toISOString(),
      is_active: form.is_active,
      banner_url: form.banner_url || null,
    };
    try {
      if (editingId) {
        await adminUpdateOfferAction(editingId, payload);
      } else {
        await adminCreateOfferAction(payload);
      }
      setModalOpen(false);
      load();
    } catch {
      // ignore
    }
  };

  const remove = async (id: string) => {
    try {
      await adminDeleteOfferAction(id);
      load();
    } catch {
      // ignore
    }
  };

  const bannerOf = (offer: OfferWithProduct) =>
    offer.banner_url ?? offer.image_url ?? offer.product?.images?.[0] ?? null;

  return (
    <div>
      <PageHeader
        title="Offres & Packs"
        subtitle={`${offers.length} offre(s)`}
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Ajouter une offre
          </PrimaryButton>
        }
      />

      <AdminCard>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Bannière</th>
                <th className="px-4 py-3">Offre</th>
                <th className="px-4 py-3">Produits</th>
                <th className="px-4 py-3">Prix pack</th>
                <th className="px-4 py-3">Prix d&apos;origine</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Période</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {offers.map((offer) => (
                <tr key={offer.id} className="hover:bg-canvas">
                  <td className="px-4 py-3">
                    <div className="grid h-12 w-16 place-items-center overflow-hidden rounded-lg border border-border bg-canvas">
                      {bannerOf(offer) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={bannerOf(offer) ?? ""}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">
                      {offer.title ?? offer.product?.title ?? "—"}
                    </p>
                    {offer.slug && (
                      <p className="text-xs text-muted-foreground">
                        /offers/{offer.slug}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {offer.items?.length
                      ? `${offer.items.length} produit(s)`
                      : offer.product_id
                        ? "1 produit"
                        : "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-primary">
                    {formatMAD(Number(offer.bundle_price ?? offer.discount_price))}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {Number(offer.original_price) > 0
                      ? formatMAD(Number(offer.original_price))
                      : offer.product?.old_price
                        ? formatMAD(Number(offer.product.old_price))
                        : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {offer.sold_count}/{offer.total_stock}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {offer.end_time
                      ? new Date(offer.end_time).toLocaleDateString("fr-FR")
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        offer.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      )}
                    >
                      {offer.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(offer)}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                        aria-label="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(offer.id)}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {offers.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Aucune offre spéciale.
            </div>
          )}
        </div>
      </AdminCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifier l'offre" : "Ajouter une offre"}
        wide
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Titre de l'offre">
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title,
                    slug: prev.slug || slugify(title),
                  }));
                }}
                className={inputCls}
                placeholder="Ex : Pack Robotique Starter"
                required
              />
            </Field>
            <Field label="Slug">
              <input
                type="text"
                value={form.slug}
                onChange={(e) => set({ slug: e.target.value })}
                className={inputCls}
                placeholder="pack-robotique-starter"
                required
              />
              <p className="mt-1 text-xs text-muted-foreground">
                /offers/{form.slug || "..."}
              </p>
            </Field>
          </div>

          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              className={inputCls}
              rows={3}
              placeholder="Décrivez ce que contient le pack et pourquoi c'est une bonne affaire…"
            />
          </Field>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-foreground">
                Produits inclus
              </span>
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Ajouter un produit
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((row, index) => {
                const p = productMap[row.product_id];
                return (
                  <div
                    key={index}
                    className="flex items-center gap-2 rounded-lg border border-border bg-canvas p-2"
                  >
                    <div className="min-w-0 flex-1">
                      <select
                        value={row.product_id}
                        onChange={(e) => updateRow(index, { product_id: e.target.value })}
                        className={cn(inputCls, "w-full")}
                      >
                        <option value="">Sélectionnez un produit</option>
                        {products.map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.title} — {formatMAD(Number(pr.price))}
                          </option>
                        ))}
                      </select>
                      {p && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Prix unitaire : {formatMAD(Number(p.price))}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                      aria-label="Retirer le produit"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
              {form.items.length === 0 && (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  Aucun produit ajouté — sélectionnez au moins un produit.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Prix pack (DH)">
              <input
                type="number"
                step="0.01"
                value={form.bundle_price}
                onChange={(e) => set({ bundle_price: e.target.value })}
                className={inputCls}
                placeholder="1199"
                required
              />
            </Field>
            <Field label="Prix d'origine (calculé)">
              <input
                type="number"
                step="0.01"
                value={form.original_price}
                onChange={(e) => set({ original_price: e.target.value })}
                className={cn(inputCls, "bg-canvas text-muted-foreground")}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Calculé automatiquement depuis les produits sélectionnés
              </p>
            </Field>
            <Field label="Réduction">
              <input
                type="text"
                readOnly
                value={
                  Number(form.original_price) > 0 && Number(form.bundle_price) > 0
                    ? `-${Math.round(
                        (1 - Number(form.bundle_price) / Number(form.original_price)) * 100
                      )}%`
                    : "—"
                }
                className={cn(inputCls, "bg-canvas text-muted-foreground")}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field label="Stock total">
              <input
                type="number"
                value={form.total_stock}
                onChange={(e) => set({ total_stock: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Vendus">
              <input
                type="number"
                value={form.sold_count}
                onChange={(e) => set({ sold_count: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Fin">
              <input
                type="datetime-local"
                value={form.end_time}
                onChange={(e) => set({ end_time: e.target.value })}
                className={inputCls}
                required
              />
            </Field>
          </div>

          <div>
            <span className="mb-1 block text-sm font-medium text-foreground">
              Bannière de l&apos;offre
            </span>
            <div className="flex items-center gap-3">
              {form.banner_url ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.banner_url}
                    alt="Aperçu de l'offre"
                    className="h-20 w-32 rounded-lg border border-border bg-canvas object-contain p-1"
                  />
                  <button
                    type="button"
                    onClick={() => set({ banner_url: "" })}
                    className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-destructive text-white"
                    aria-label="Retirer la bannière"
                  >
                    &times;
                  </button>
                </div>
              ) : (
                <div className="grid h-20 w-32 place-items-center rounded-lg border border-dashed border-border bg-canvas">
                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary">
                <ImageIcon className="h-4 w-4" />
                Téléverser
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpload}
                  className="hidden"
                />
              </label>
              {uploading && (
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Upload...
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Image large mise en avant sur la page de l&apos;offre (offers). Si vide, la
              première image du premier produit est utilisée.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => set({ is_active: e.target.checked })}
              className="h-4 w-4 accent-primary"
            />
            Offre active
          </label>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <GhostButton type="button" onClick={() => setModalOpen(false)}>
              Annuler
            </GhostButton>
            <CharcoalButton type="submit">Enregistrer</CharcoalButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}