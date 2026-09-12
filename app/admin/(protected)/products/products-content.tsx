"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Image as ImageIcon,
  X,
  ArrowLeft,
  ArrowRight,
  ListPlus,
  Link as LinkIcon,
  Upload,
  Loader2,
} from "lucide-react";
import {
  fetchAdminProductList,
  fetchCategories,
  fetchProductById,
} from "@/lib/supabase";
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
import type { Category, Product, ProductSpecs } from "@/types";
import {
  adminCreateProductAction,
  adminUpdateProductAction,
  adminDeleteProductAction,
} from "./actions";
import { adminUploadImageAction } from "../actions";

interface ProductForm {
  title: string;
  slug: string;
  sku: string;
  reference: string;
  type: "standard" | "pack";
  category_id: string;
  subcategory_id: string;
  description: string;
  price: string;
  old_price: string;
  stock_quantity: string;
  is_in_stock: boolean;
  stock_status: string;
  images: string[];
  technical_specs: [string, string][];
  features_list: string[];
  datasheet_url: string;
}

const STOCK_OPTIONS = ["EN STOCK", "RUPTURE", "SUR COMMANDE"];

const EMPTY: ProductForm = {
  title: "",
  slug: "",
  sku: "",
  reference: "",
  type: "standard",
  category_id: "",
  subcategory_id: "",
  description: "",
  price: "",
  old_price: "",
  stock_quantity: "0",
  is_in_stock: true,
  stock_status: "EN STOCK",
  images: [],
  technical_specs: [],
  features_list: [],
  datasheet_url: "",
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export default function ProductsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fetchingEdit, setFetchingEdit] = useState(false);
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      const [p, c] = await Promise.all([
        fetchAdminProductList(),
        fetchCategories(),
      ]);
      setProducts(p as Product[]);
      setCategories(c as Category[]);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [p, c] = await Promise.all([
          fetchAdminProductList(),
          fetchCategories(),
        ]);
        if (ignore) return;
        setProducts(p as Product[]);
        setCategories(c as Category[]);
      } catch {
        // ignore
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.sku ?? "").toLowerCase().includes(q) ||
        (p.reference ?? "").toLowerCase().includes(q);
      const matchCat = catFilter === "all" || p.category_id === catFilter;
      return matchQ && matchCat;
    });
  }, [products, search, catFilter]);

  // Subcategories are rows in `categories` whose parent_id references the
  // selected main category. Normalize both sides to strings so the match is
  // safe regardless of whether Supabase returns UUIDs as strings or numbers.
  const subcategories = useMemo(() => {
    if (!form.category_id) return [];
    const parentId = String(form.category_id);
    return categories.filter(
      (c) => c.parent_id != null && String(c.parent_id) === parentId
    );
  }, [categories, form.category_id]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = async (p: Product) => {
    setFetchingEdit(true);
    try {
      const full = await fetchProductById(p.id);
      if (!full) return;
      setEditingId(p.id);
      const linked = categories.find((c) => c.id === p.category_id);
      const isSubcategory = !!linked?.parent_id;
      const specsMap: ProductSpecs = full.technical_specs ?? full.specs ?? {};
      setForm({
        title: full.title,
        slug: full.slug,
        sku: full.sku ?? "",
        reference: full.reference ?? "",
        type: full.type,
        category_id: isSubcategory ? (linked?.parent_id ?? "") : (linked?.id ?? ""),
        subcategory_id: isSubcategory ? (linked?.id ?? "") : "",
        description: full.description,
        price: String(full.price),
        old_price: full.old_price ? String(full.old_price) : "",
        stock_quantity: String(full.stock_quantity),
        is_in_stock: full.is_in_stock,
        stock_status:
          full.stock_status ||
          (full.is_in_stock ? "EN STOCK" : "RUPTURE"),
        images: full.images ?? [],
        technical_specs: Object.entries(specsMap).map(([k, v]) => [
          k,
          Array.isArray(v) ? v.join(", ") : String(v),
        ]),
        features_list: full.features_list ?? [],
        datasheet_url: full.datasheet_url ?? "",
      });
      setModalOpen(true);
    } catch {
      // ignore
    } finally {
      setFetchingEdit(false);
    }
  };

  const handleImagesUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const { url } = await adminUploadImageAction("products", formData);
        urls.push(url);
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    } catch {
      // ignore
    }
    setUploading(false);
    e.target.value = "";
  };

  const moveImage = (index: number, dir: -1 | 1) => {
    setForm((prev) => {
      const images = [...prev.images];
      const target = index + dir;
      if (target < 0 || target >= images.length) return prev;
      [images[index], images[target]] = [images[target], images[index]];
      return { ...prev, images };
    });
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, j) => j !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const technicalSpecs: ProductSpecs = {};
    form.technical_specs.forEach(([k, v]) => {
      if (k.trim()) technicalSpecs[k.trim()] = v;
    });
    const features = form.features_list
      .map((f) => f.trim())
      .filter((f) => f.length > 0);
    const categoryId = form.subcategory_id || form.category_id;
    const payload = {
      title: form.title,
      slug: form.slug || slugify(form.title),
      sku: form.sku || null,
      reference: form.reference || null,
      type: form.type,
      category_id: categoryId || null,
      description: form.description,
      price: Number(form.price),
      old_price: form.old_price ? Number(form.old_price) : null,
      stock_quantity: Number(form.stock_quantity) || 0,
      is_in_stock: form.is_in_stock,
      stock_status: form.stock_status || null,
      images: form.images,
      technical_specs: technicalSpecs,
      features_list: features,
      datasheet_url: form.datasheet_url || null,
    };
    try {
      if (editingId) {
        await adminUpdateProductAction(editingId, payload);
      } else {
        await adminCreateProductAction(payload);
      }
      setModalOpen(false);
      load();
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (id: string) => {
    try {
      await adminDeleteProductAction(id);
      load();
    } catch {
      // ignore
    }
  };

  return (
    <div>
      <PageHeader
        title="Produits & Packs"
        subtitle={`${products.length} produit(s)`}
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Ajouter un produit
          </PrimaryButton>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className={cn(inputCls, "w-64 pl-9")}
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={cn(inputCls, "w-56")}
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <AdminCard>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Produit</th>
                <th className="px-4 py-3">Réf.</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3">Prix</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-canvas">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images?.[0] ? (
                        <img
                          src={p.images[0]}
                          alt={p.title}
                          className="h-10 w-10 rounded-lg bg-canvas object-contain"
                        />
                      ) : (
                        <span className="grid h-10 w-10 place-items-center rounded-lg bg-canvas">
                          <ImageIcon className="h-5 w-5 text-muted-foreground" />
                        </span>
                      )}
                      <div>
                        <p className="font-medium text-foreground">
                          {p.title}
                        </p>
                        <span className="text-xs font-semibold uppercase text-primary">
                          {p.type === "pack" ? "Pack" : "Produit"}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {p.reference ?? p.sku}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {categories.find((c) => c.id === p.category_id)?.name ??
                      "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-primary">
                    {formatMAD(Number(p.price))}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        p.stock_quantity <= 10
                          ? "bg-red-100 text-red-600"
                          : "bg-green-100 text-green-700"
                      )}
                    >
                      {p.stock_quantity} {!p.is_in_stock && "· Épuisé"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        disabled={fetchingEdit}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-60"
                        aria-label="Modifier"
                      >
                        {fetchingEdit ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Pencil className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProduct(p.id)}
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
          {filtered.length === 0 && (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Aucun produit trouvé.
            </div>
          )}
        </div>
      </AdminCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifier le produit" : "Ajouter un produit"}
        wide
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Titre">
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    title: e.target.value,
                    slug: prev.slug || slugify(e.target.value),
                  }))
                }
                className={inputCls}
                required
              />
            </Field>
            <Field label="Slug (auto)">
              <input
                type="text"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                }
                className={inputCls}
              />
            </Field>
            <Field label="Référence (ex: REF: 3A115)">
              <input
                type="text"
                value={form.reference}
                placeholder="REF: 3A115"
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, reference: e.target.value }))
                }
                className={inputCls}
              />
            </Field>
            <Field label="SKU">
              <input
                type="text"
                value={form.sku}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, sku: e.target.value }))
                }
                className={inputCls}
              />
            </Field>
            <Field label="Type">
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    type: e.target.value as "standard" | "pack",
                  }))
                }
                className={inputCls}
              >
                <option value="standard">Produit standard</option>
                <option value="pack">Pack</option>
              </select>
            </Field>
            <Field label="Statut du stock">
              <select
                value={form.stock_status}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    stock_status: value,
                    is_in_stock: value !== "RUPTURE",
                  }));
                }}
                className={inputCls}
              >
                {STOCK_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Catégorie" className="sm:col-span-2">
              <select
                value={form.category_id}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    category_id: e.target.value,
                    subcategory_id: "",
                  }))
                }
                className={inputCls}
              >
                <option value="">Aucune catégorie</option>
                {categories
                  .filter((c) => !c.parent_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field
              label="Sous-catégorie"
              className="sm:col-span-2"
            >
              <select
                value={form.subcategory_id}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    subcategory_id: e.target.value,
                  }))
                }
                disabled={!form.category_id}
                className={cn(inputCls, !form.category_id && "opacity-50")}
              >
                <option value="">
                  {form.category_id
                    ? "Aucune sous-catégorie"
                    : "Sélectionnez d'abord une catégorie"}
                </option>
                {subcategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Prix (DH)" className="sm:col-span-2">
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, price: e.target.value }))
                }
                className={inputCls}
                required
              />
            </Field>
            <Field label="Ancien prix (DH)">
              <input
                type="number"
                step="0.01"
                value={form.old_price}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, old_price: e.target.value }))
                }
                className={inputCls}
              />
            </Field>
            <Field label="Quantité en stock">
              <input
                type="number"
                value={form.stock_quantity}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    stock_quantity: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </Field>
            <Field label="Lien datasheet (PDF)" className="sm:col-span-2">
              <div className="relative">
                <LinkIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="url"
                  value={form.datasheet_url}
                  placeholder="https://..."
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      datasheet_url: e.target.value,
                    }))
                  }
                  className={cn(inputCls, "pl-9")}
                />
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_in_stock}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    is_in_stock: e.target.checked,
                    stock_status: e.target.checked
                      ? prev.stock_status || "EN STOCK"
                      : "RUPTURE",
                  }))
                }
                className="h-4 w-4 accent-primary"
              />
              Disponible en stock
            </label>
            <Field label="Description détaillée" className="sm:col-span-2">
              <textarea
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                rows={4}
                className={inputCls}
              />
            </Field>
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-foreground">
              Galerie d&apos;images ({form.images.length})
            </span>
            <div className="flex flex-wrap items-start gap-3">
              {form.images.map((img, i) => (
                <div
                  key={i}
                  className="group relative shrink-0 overflow-hidden rounded-lg border border-border"
                >
                  <img
                    src={img}
                    alt=""
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/60 px-1 py-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => moveImage(i, -1)}
                      disabled={i === 0}
                      className="grid h-6 w-6 place-items-center rounded text-white disabled:opacity-30 hover:bg-white/20"
                      aria-label="Déplacer vers la gauche"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImage(i, 1)}
                      disabled={i === form.images.length - 1}
                      className="grid h-6 w-6 place-items-center rounded text-white disabled:opacity-30 hover:bg-white/20"
                      aria-label="Déplacer vers la droite"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-destructive text-white"
                    aria-label="Supprimer l'image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label className="grid h-20 w-20 cursor-pointer flex-col place-items-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesUpload}
                  className="hidden"
                />
                {uploading ? (
                  <span className="px-1 text-center text-[10px]">
                    Upload...
                  </span>
                ) : (
                  <>
                    <Upload className="h-5 w-5" />
                    <span className="text-[10px] font-medium">Ajouter</span>
                  </>
                )}
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-border p-4">
            <span className="mb-3 block text-sm font-bold uppercase tracking-wide text-foreground">
              Spécifications techniques (clé / valeur)
            </span>
            <div className="space-y-2">
              {form.technical_specs.map(([k, v], i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Clé (ex: MODÈLE)"
                    value={k}
                    onChange={(e) =>
                      setForm((prev) => {
                        const specs = [...prev.technical_specs];
                        specs[i] = [e.target.value, v];
                        return { ...prev, technical_specs: specs };
                      })
                    }
                    className={cn(inputCls, "w-1/3")}
                  />
                  <input
                    type="text"
                    placeholder="Valeur"
                    value={v}
                    onChange={(e) =>
                      setForm((prev) => {
                        const specs = [...prev.technical_specs];
                        specs[i] = [k, e.target.value];
                        return { ...prev, technical_specs: specs };
                      })
                    }
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        technical_specs: prev.technical_specs.filter(
                          (_, j) => j !== i
                        ),
                      }))
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                    aria-label="Supprimer la spec"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <GhostButton
              type="button"
              className="mt-3"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  technical_specs: [...prev.technical_specs, ["", ""]],
                }))
              }
            >
              <Plus className="h-4 w-4" />
              Ajouter une spécification
            </GhostButton>
          </div>

          <div className="rounded-xl border border-border p-4">
            <span className="mb-3 block text-sm font-bold uppercase tracking-wide text-foreground">
              Détails du composant — points clés
            </span>
            <div className="space-y-2">
              {form.features_list.map((feature, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder={`Point ${i + 1} (ex: Protection surintensité)`}
                    value={feature}
                    onChange={(e) =>
                      setForm((prev) => {
                        const features = [...prev.features_list];
                        features[i] = e.target.value;
                        return { ...prev, features_list: features };
                      })
                    }
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        features_list: prev.features_list.filter(
                          (_, j) => j !== i
                        ),
                      }))
                    }
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                    aria-label="Supprimer le point"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <GhostButton
              type="button"
              className="mt-3"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  features_list: [...prev.features_list, ""],
                }))
              }
            >
              <ListPlus className="h-4 w-4" />
              Ajouter un point clé
            </GhostButton>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <GhostButton type="button" onClick={() => setModalOpen(false)}>
              Annuler
            </GhostButton>
            <CharcoalButton type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : "Enregistrer"}
            </CharcoalButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}