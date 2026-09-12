"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { fetchCategories } from "@/lib/supabase";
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
import type { Category } from "@/types";
import {
  adminCreateCategoryAction,
  adminUpdateCategoryAction,
  adminDeleteCategoryAction,
} from "./actions";

interface FormState {
  name: string;
  slug: string;
  icon: string;
  parent_id: string;
  display_order: string;
}

const EMPTY: FormState = {
  name: "",
  slug: "",
  icon: "",
  parent_id: "",
  display_order: "0",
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

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);

  const load = async () => {
    try {
      setCategories((await fetchCategories()) as Category[]);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await fetchCategories();
        if (!ignore) setCategories(data as Category[]);
      } catch {
        // ignore
      }
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const parents = categories.filter((c) => !c.parent_id);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      slug: c.slug,
      icon: c.icon ?? "",
      parent_id: c.parent_id ?? "",
      display_order: String(c.display_order ?? 0),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        slug: form.slug || slugify(form.name),
        icon: form.icon || null,
        parent_id: form.parent_id || null,
        display_order: Number(form.display_order) || 0,
      };
      if (editingId) {
        await adminUpdateCategoryAction(editingId, payload);
      } else {
        await adminCreateCategoryAction(payload);
      }
      setModalOpen(false);
      load();
    } catch {
      // ignore
    }
  };

  const removeCategory = async (id: string) => {
    try {
      await adminDeleteCategoryAction(id);
      load();
    } catch {
      // ignore
    }
  };

  const childrenOf = (id: string) =>
    categories.filter((c) => c.parent_id === id);

  return (
    <div>
      <PageHeader
        title="Catégories & sous-catégories"
        subtitle={`${categories.length} catégorie(s)`}
        action={
          <PrimaryButton onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Ajouter
          </PrimaryButton>
        }
      />

      <AdminCard>
        <div className="divide-y divide-border">
          {parents.map((parent) => (
            <div key={parent.id} className="p-2">
              <div className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-canvas">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-white text-xs font-bold uppercase">
                    {parent.name.slice(0, 2)}
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      {parent.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      /{parent.slug}
                      {parent.icon && ` · icône: ${parent.icon}`}
                    </p>
                  </div>
                  <span className="ml-2 rounded-full bg-canvas px-2 py-0.5 text-xs text-muted-foreground">
                    {childrenOf(parent.id).length} sous-catégories
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(parent)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                    aria-label="Modifier"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCategory(parent.id)}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {childrenOf(parent.id).length > 0 && (
                <div className="ml-5 mt-1 space-y-1 border-l border-border pl-4">
                  {childrenOf(parent.id).map((child) => (
                    <div
                      key={child.id}
                      className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-canvas"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {child.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          /{child.slug}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(child)}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                          aria-label="Modifier"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCategory(child.id)}
                          className="grid h-7 w-7 place-items-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                          aria-label="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </AdminCard>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Modifier la catégorie" : "Ajouter une catégorie"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Nom">
            <input
              type="text"
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                  slug: prev.slug || slugify(e.target.value),
                }))
              }
              className={inputCls}
              required
            />
          </Field>
          <Field label="Slug">
            <input
              type="text"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: slugify(e.target.value) }))
              }
              className={inputCls}
            />
          </Field>
          <Field label="Icône (nom Lucide)">
            <input
              type="text"
              value={form.icon}
              onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value }))}
              placeholder="ex: Cpu"
              className={inputCls}
            />
          </Field>
          <Field label="Catégorie parente (sous-catégorie)">
            <select
              value={form.parent_id}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, parent_id: e.target.value }))
              }
              className={inputCls}
            >
              <option value="">Aucune (catégorie principale)</option>
              {parents
                .filter((p) => p.id !== editingId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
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
