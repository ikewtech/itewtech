"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  ExternalLink,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { fetchAllBrands } from "@/lib/supabase";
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
import type { Brand } from "@/types";
import {
  adminCreateBrandAction,
  adminUpdateBrandAction,
  adminDeleteBrandAction,
} from "./actions";
import { adminUploadImageAction } from "../actions";

interface FormState {
  name: string;
  logo_url: string;
  link_url: string;
  display_order: string;
  is_active: boolean;
}

const EMPTY: FormState = {
  name: "",
  logo_url: "",
  link_url: "",
  display_order: "0",
  is_active: true,
};

export default function AdminBrands() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setBrands((await fetchAllBrands()) as Brand[]);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await fetchAllBrands();
        if (!ignore) setBrands(data as Brand[]);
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
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (b: Brand) => {
    setEditingId(b.id);
    setForm({
      name: b.name,
      logo_url: b.logo_url ?? "",
      link_url: b.link_url ?? "",
      display_order: String(b.display_order),
      is_active: b.is_active,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { url } = await adminUploadImageAction("brand", formData);
      setForm((prev) => ({ ...prev, logo_url: url }));
    } catch (err) {
      setError(
        "Échec du téléversement du logo. Vérifiez la connexion et les permissions de stockage (bucket « brand »)."
      );
      console.error(err);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!form.name.trim()) {
      setError("Le nom de la marque est obligatoire.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const payload = {
      name: form.name,
      logo_url: form.logo_url || null,
      link_url: form.link_url || null,
      display_order: Number(form.display_order) || 0,
      is_active: form.is_active,
    };
    try {
      if (editingId) {
        await adminUpdateBrandAction(editingId, payload);
      } else {
        await adminCreateBrandAction(payload);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(
        "Échec de l'enregistrement de la marque. Vérifiez les permissions SQL (RLS) sur la table « brands »."
      );
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (b: Brand) => {
    try {
      await adminUpdateBrandAction(b.id, { is_active: !b.is_active });
      load();
    } catch {
      // ignore
    }
  };

  const remove = async (id: string) => {
    try {
      await adminDeleteBrandAction(id);
      load();
    } catch {
      // ignore
    }
  };

  return (
    <div>
      <PageHeader
        title="Marques"
        subtitle={`${brands.length} marque(s)`}
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Ajouter une marque
          </PrimaryButton>
        }
      />

      <AdminCard className="overflow-hidden">
        {brands.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            Aucune marque pour le moment. Cliquez sur « Ajouter une marque ».
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {brands.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-4 px-4 py-3"
              >
                <div className="grid h-14 w-20 shrink-0 place-items-center rounded-lg border border-border bg-canvas">
                  {b.logo_url ? (
                    <img
                      src={b.logo_url}
                      alt={b.name}
                      className="max-h-10 max-w-16 object-contain"
                    />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">
                    {b.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    Ordre : {b.display_order}
                    {b.link_url && (
                      <span className="ml-2 inline-flex items-center gap-0.5">
                        <ExternalLink className="h-3 w-3" />
                        {b.link_url}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleActive(b)}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    b.is_active
                      ? "bg-green-100 text-green-700 hover:bg-green-200"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  )}
                >
                  {b.is_active ? "Active" : "Inactive"}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(b)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                  aria-label="Modifier"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(b.id)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                  aria-label="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifier la marque" : "Ajouter une marque"}
        wide
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nom de la marque" className="sm:col-span-2">
              <input
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="ex : Espressif"
                className={inputCls}
                required
              />
            </Field>

            <div className="sm:col-span-2">
              <span className="mb-1 block text-sm font-medium text-foreground">
                Logo (PNG transparent recommandé)
              </span>
              <div className="flex items-center gap-3">
                {form.logo_url && (
                  <img
                    src={form.logo_url}
                    alt="aperçu du logo"
                    className="h-20 w-20 rounded-lg border border-border bg-canvas object-contain p-1"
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
                  <span className="text-xs text-muted-foreground">
                    Upload...
                  </span>
                )}
              </div>
            </div>

            <Field label="Lien (optionnel)" className="sm:col-span-2">
              <input
                type="text"
                value={form.link_url}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, link_url: e.target.value }))
                }
                placeholder="https://..."
                className={inputCls}
              />
            </Field>

            <Field label="Ordre d'affichage">
              <input
                type="number"
                value={form.display_order}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    display_order: e.target.value,
                  }))
                }
                className={cn(inputCls, "w-32")}
              />
            </Field>

            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    is_active: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-primary"
              />
              Marque active
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <GhostButton
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={isSubmitting}
            >
              Annuler
            </GhostButton>
            <CharcoalButton type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                "Enregistrer"
              )}
            </CharcoalButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}