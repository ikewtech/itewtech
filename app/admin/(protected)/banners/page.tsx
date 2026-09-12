"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { revalidateStorefrontBanners } from "./actions";
import {
  fetchAdminBannersAction,
  adminCreateBannerAction,
  adminUpdateBannerAction,
  adminDeleteBannerAction,
} from "./actions";
import { adminUploadImageAction } from "../actions";
import { cn } from "@/lib/utils";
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
import type { BannerSlide } from "@/types";

interface FormState {
  title: string;
  subtitle: string;
  tag: string;
  product_image: string;
  cta_link: string;
  display_order: string;
  is_active: boolean;
}

const EMPTY: FormState = {
  title: "",
  subtitle: "",
  tag: "",
  product_image: "",
  cta_link: "",
  display_order: "0",
  is_active: true,
};

export default function AdminBanners() {
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      setBanners(await fetchAdminBannersAction());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await fetchAdminBannersAction();
        if (!ignore) setBanners(data);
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

  const openEdit = (b: BannerSlide) => {
    setEditingId(b.id);
    setForm({
      title: b.title,
      subtitle: b.subtitle ?? "",
      tag: b.tag ?? "",
      product_image: b.product_image ?? "",
      cta_link: b.cta_link ?? "",
      display_order: String(b.display_order),
      is_active: b.is_active,
    });
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { url } = await adminUploadImageAction("banners", formData);
      setForm((prev) => ({ ...prev, product_image: url }));
    } catch {
      // ignore
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      subtitle: form.subtitle || null,
      tag: form.tag || null,
      product_image: form.product_image || null,
      cta_link: form.cta_link || null,
      display_order: Number(form.display_order) || 0,
      is_active: form.is_active,
    };
    try {
      if (editingId) {
        await adminUpdateBannerAction(editingId, payload);
      } else {
        await adminCreateBannerAction(payload);
      }
      setModalOpen(false);
      load();
      await revalidateStorefrontBanners();
    } catch {
      // ignore
    }
  };

  const remove = async (id: string) => {
    try {
      await adminDeleteBannerAction(id);
      load();
      await revalidateStorefrontBanners();
    } catch {
      // ignore
    }
  };

  return (
    <div>
      <PageHeader
        title="Bannières & Hero Slides"
        subtitle={`${banners.length} bannière(s) active(s)`}
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Ajouter
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {banners.map((b) => (
          <AdminCard key={b.id} className="overflow-hidden">
            <div className="relative h-32 bg-navy">
              {b.product_image ? (
                <img
                  src={b.product_image}
                  alt={b.title}
                  className="h-full w-full object-cover opacity-80"
                />
              ) : (
                <div className="grid h-full w-full place-items-center">
                  <ImageIcon className="h-8 w-8 text-white/40" />
                </div>
              )}
              <span
                className={cn(
                  "absolute left-2 top-2 rounded-full px-2 py-0.5 text-xs font-semibold",
                  b.is_active
                    ? "bg-green-500 text-white"
                    : "bg-gray-500 text-white"
                )}
              >
                {b.is_active ? "Active" : "Inactive"}
              </span>
            </div>
            <div className="p-4">
              <h3 className="font-bold text-foreground">{b.title}</h3>
              {b.tag && (
                <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  {b.tag}
                </span>
              )}
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {b.subtitle}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(b)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary"
                >
                  <Pencil className="h-3.5 w-3.5" /> Modifier
                </button>
                <button
                  type="button"
                  onClick={() => remove(b.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-destructive hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </button>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifier la bannière" : "Ajouter une bannière"}
        wide
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Titre" className="sm:col-span-2">
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className={inputCls}
                required
              />
            </Field>
            <Field label="Sous-titre" className="sm:col-span-2">
              <textarea
                value={form.subtitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                }
                rows={2}
                className={inputCls}
              />
            </Field>
            <Field label="Tag">
              <input
                type="text"
                value={form.tag}
                onChange={(e) => setForm((prev) => ({ ...prev, tag: e.target.value }))}
                placeholder="ex: NOUVEAUTÉ HIGH-TECH"
                className={inputCls}
              />
            </Field>
            <Field label="Lien CTA">
              <input
                type="text"
                value={form.cta_link}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, cta_link: e.target.value }))
                }
                placeholder="/products/..."
                className={inputCls}
              />
            </Field>
            <Field label="Ordre d'affichage" className="sm:col-span-2">
              <input
                type="number"
                value={form.display_order}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, display_order: e.target.value }))
                }
                className={cn(inputCls, "w-32")}
              />
            </Field>
            <div className="sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-foreground">
                Image produit (PNG transparent)
              </span>
              <div className="flex items-center gap-3">
                {form.product_image && (
                  <img
                    src={form.product_image}
                    alt="aperçu"
                    className="h-20 w-20 rounded-lg border border-border object-contain bg-canvas p-1"
                  />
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
                  <span className="text-xs text-muted-foreground">Upload...</span>
                )}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="h-4 w-4 accent-primary"
              />
              Bannière active
            </label>
          </div>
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
