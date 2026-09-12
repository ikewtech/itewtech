"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Clock,
  Eye,
  EyeOff,
  Save,
  Check,
  Heading2,
  Heading3,
  Bold,
  Italic,
  FileCode,
  Quote,
  AlignLeft,
  AlignRight,
  Maximize2,
  Upload,
  Pilcrow,
  Loader2 as LoadIcon,
} from "lucide-react";
import {
  fetchSiteSettings,
} from "@/lib/supabase";
import {
  fetchAdminPostsAction,
  adminSavePostAction,
  adminDeletePostAction,
  adminSaveBlogSettingsAction,
} from "./actions";
import { adminUploadImageAction } from "../actions";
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
import { cn } from "@/lib/utils";
import type { BlogPost, SiteSettings } from "@/types";

const BLOG_CATEGORIES = [
  "Arduino",
  "ESP32",
  "3D Printing",
  "Robotique",
  "Électronique",
  "IoT",
  "Tutoriel",
  "Actualité",
];

interface FormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string;
  images: string[];
  reading_time: string;
  category: string;
  tags: string;
  author: string;
  is_published: boolean;
}

const EMPTY: FormState = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featured_image: "",
  images: [],
  reading_time: "",
  category: "",
  tags: "",
  author: "IKEWTECH",
  is_published: true,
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ToolbarBtn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="grid h-8 w-8 place-items-center rounded-md border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
    >
      {children}
    </button>
  );
}

export default function AdminBlog() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [uploadingMany, setUploadingMany] = useState(false);
  const [saving, setSaving] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  const [aboutTitle, setAboutTitle] = useState("");
  const [aboutText, setAboutText] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const load = async () => {
    try {
      const [allPosts, settings] = await Promise.all([
        fetchAdminPostsAction(),
        fetchSiteSettings(),
      ]);
      setPosts(allPosts as BlogPost[]);
      const map: Record<string, string> = {};
      (settings as SiteSettings[]).forEach((s) => {
        map[s.key] =
          typeof s.value === "string"
            ? s.value.replace(/^"|"$/g, "")
            : JSON.stringify(s.value);
      });
      if (map.about_blog_title) setAboutTitle(map.about_blog_title);
      if (map.about_blog_text) setAboutText(map.about_blog_text);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const [allPosts, settings] = await Promise.all([
          fetchAdminPostsAction(),
          fetchSiteSettings(),
        ]);
        if (ignore) return;
        setPosts(allPosts as BlogPost[]);
        const map: Record<string, string> = {};
        (settings as SiteSettings[]).forEach((s) => {
          map[s.key] =
            typeof s.value === "string"
              ? s.value.replace(/^"|"$/g, "")
              : JSON.stringify(s.value);
        });
        if (map.about_blog_title) setAboutTitle(map.about_blog_title);
        if (map.about_blog_text) setAboutText(map.about_blog_text);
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
    setFeaturedPreview(null);
    setModalOpen(true);
  };

  const openEdit = (post: BlogPost) => {
    setEditingId(post.id);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? "",
      content: post.content,
      featured_image: post.featured_image ?? post.cover_image ?? "",
      images: post.images ?? [],
      reading_time: post.reading_time ?? "",
      category: post.category ?? "",
      tags: (post.tags ?? []).join(", "),
      author: post.author ?? "IKEWTECH",
      is_published: post.is_published ?? true,
    });
    setFeaturedPreview(null);
    setModalOpen(true);
  };

  const [featuredPreview, setFeaturedPreview] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setFeaturedPreview(preview);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { url } = await adminUploadImageAction("brand", formData);
      setForm((prev) => ({ ...prev, featured_image: url }));
    } catch {
      // ignore
    } finally {
      URL.revokeObjectURL(preview);
      setUploading(false);
      setFeaturedPreview(null);
      e.target.value = "";
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const previews = files.map((f) => URL.createObjectURL(f));
    setUploadingMany(true);
    try {
      const urls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const { url } = await adminUploadImageAction("brand", formData);
        urls.push(url);
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    } catch {
      // ignore
    }
    previews.forEach((p) => URL.revokeObjectURL(p));
    setUploadingMany(false);
    e.target.value = "";
  };

  const removeGalleryImage = (url: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((i) => i !== url),
    }));
  };

  const insertHtml = (html: string, marker?: string) => {
    const ta = contentRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    ta.setRangeText(html, start, end, "end");
    const next = ta.value;
    setForm((prev) => ({ ...prev, content: next }));
    if (marker) {
      const markStart = next.indexOf(marker, start);
      if (markStart >= 0) ta.setSelectionRange(markStart, markStart + marker.length);
    }
    ta.focus();
  };

  const insertImage = (url: string, align: "left" | "right" | "wide") => {
    const cls =
      align === "left"
        ? "blog-img blog-img-left"
        : align === "right"
        ? "blog-img blog-img-right"
        : "blog-img blog-img-wide";
    insertHtml(
      `<figure class="${cls}"><img src="${url}" alt="Image" /><figcaption>Légende</figcaption></figure>\n`
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      title: form.title,
      slug: form.slug || slugify(form.title),
      excerpt: form.excerpt || null,
      content: form.content,
      featured_image: form.featured_image || null,
      images: form.images,
      reading_time: form.reading_time || null,
      category: form.category || null,
      tags,
      author: form.author || "IKEWTECH",
      is_published: form.is_published,
    };
    try {
      await adminSavePostAction({ ...payload, id: editingId });
      setModalOpen(false);
      load();
    } catch {
      // ignore
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    try {
      await adminDeletePostAction(id);
      load();
    } catch {
      // ignore
    }
  };

  const saveSettings = async () => {
    setSettingsSaving(true);
    setSettingsSaved(false);
    try {
      await adminSaveBlogSettingsAction({
        about_blog_title: aboutTitle,
        about_blog_text: aboutText,
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch {
      // ignore
    }
    setSettingsSaving(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* ── Posts list & CRUD ─────────────────────────────── */}
      <div className="space-y-6 xl:col-span-2">
        <PageHeader
          title="Articles Blog"
          subtitle={`${posts.length} article(s)`}
          action={
            <PrimaryButton onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Nouvel article
            </PrimaryButton>
          }
        />

        <AdminCard>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-3">Article</th>
                  <th className="px-4 py-3">Catégorie</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">État</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-canvas">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-canvas">
                          {post.featured_image || post.cover_image ? (
                            <img
                              src={
                                post.featured_image ||
                                post.cover_image!
                              }
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-5 w-5 text-muted-foreground" />
                          )}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">
                            {post.title}
                          </p>
                          {post.reading_time && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {post.reading_time}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {post.category ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDate(post.published_at)}
                    </td>
                    <td className="px-4 py-3">
                      {post.is_published ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                          <Eye className="h-3 w-3" />
                          Publié
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <EyeOff className="h-3 w-3" />
                          Brouillon
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(post)}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                          aria-label="Modifier"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(post.id)}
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
            {posts.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Aucun article.
              </div>
            )}
          </div>
        </AdminCard>

        {/* ── Create / Edit modal ─────────────────────────── */}
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? "Modifier l'article" : "Nouvel article"}
          wide
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Titre" className="sm:col-span-2">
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

              <Field label="Slug">
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: slugify(e.target.value),
                    }))
                  }
                  className={inputCls}
                />
              </Field>

              <Field label="Catégorie">
                <input
                  type="text"
                  list="blog-categories"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      category: e.target.value,
                    }))
                  }
                  className={inputCls}
                  placeholder="ex: Arduino"
                />
                <datalist id="blog-categories">
                  {BLOG_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>

              <Field label="Temps de lecture">
                <input
                  type="text"
                  value={form.reading_time}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      reading_time: e.target.value,
                    }))
                  }
                  className={inputCls}
                  placeholder="ex: 5 min"
                />
              </Field>

              <Field label="Auteur">
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, author: e.target.value }))
                  }
                  className={inputCls}
                />
              </Field>

              <Field label="Extrait" className="sm:col-span-2">
                <textarea
                  value={form.excerpt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                  rows={2}
                  className={inputCls}
                  placeholder="Résumé court de l'article (optionnel)"
                />
              </Field>

              <Field
                label="Tags / Composants (séparés par des virgules)"
                className="sm:col-span-2"
              >
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tags: e.target.value }))
                  }
                  className={inputCls}
                  placeholder="ex: ESP32, Servomoteur, LED"
                />
              </Field>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-foreground">
                  Image de couverture
                </span>
                <div className="flex items-center gap-3">
                  {(form.featured_image || uploading) && (
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border border-border bg-canvas">
                      <img
                        src={uploading ? featuredPreview ?? "" : form.featured_image}
                        alt="aperçu"
                        className="h-full w-full object-cover"
                      />
                      {uploading && (
                        <div className="absolute inset-0 grid place-items-center bg-black/40">
                          <LoadIcon className="h-5 w-5 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary">
                    {uploading ? (
                      <LoadIcon className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                    {form.featured_image ? "Remplacer" : "Téléverser"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1 block text-sm font-medium text-foreground">
                  Images supplémentaires (galerie)
                </span>
                {form.images.length > 0 && (
                  <div className="mb-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {form.images.map((url, i) => (
                      <div
                        key={`${url}-${i}`}
                        className="overflow-hidden rounded-lg border border-border"
                      >
                        <img
                          src={url}
                          alt={`Image ${i + 1}`}
                          className="h-24 w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-1 bg-white px-1.5 py-1">
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => insertImage(url, "left")}
                              title="Insérer flottant à gauche"
                              className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary"
                            >
                              <AlignLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertImage(url, "right")}
                              title="Insérer flottant à droite"
                              className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary"
                            >
                              <AlignRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => insertImage(url, "wide")}
                              title="Insérer pleine largeur"
                              className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-primary"
                            >
                              <Maximize2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(url)}
                            title="Retirer de la galerie"
                            className="grid h-7 w-7 place-items-center rounded text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary">
                  {uploadingMany ? (
                    <LoadIcon className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {uploadingMany ? "Téléversement..." : "Ajouter des images"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
                <p className="mt-2 text-xs text-muted-foreground">
                  Téléversez plusieurs images, puis utilisez les flèches sous
                  chaque vignette pour les insérer dans le texte (flottant à
                  gauche, flottant à droite ou pleine largeur).
                </p>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-2">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_published: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-primary"
                />
                Publié (visible sur le blog)
              </label>

              <Field label="Contenu (HTML)" className="sm:col-span-2">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <ToolbarBtn
                    onClick={() =>
                      insertHtml("<h2>Titre de section</h2>\n", "Titre de section")
                    }
                    title="Titre H2"
                  >
                    <Heading2 className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onClick={() =>
                      insertHtml("<h3>Titre de sous-section</h3>\n", "Titre de sous-section")
                    }
                    title="Titre H3"
                  >
                    <Heading3 className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onClick={() =>
                      insertHtml("<p>Texte du paragraphe...</p>\n", "Texte du paragraphe...")
                    }
                    title="Paragraphe"
                  >
                    <Pilcrow className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <span className="mx-1 h-5 w-px bg-border" />
                  <ToolbarBtn
                    onClick={() => insertHtml("<strong>texte en gras</strong>", "texte en gras")}
                    title="Gras"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onClick={() => insertHtml("<em>texte en italique</em>", "texte en italique")}
                    title="Italique"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <span className="mx-1 h-5 w-px bg-border" />
                  <ToolbarBtn
                    onClick={() =>
                      insertHtml(
                        "<pre><code>// votre code ici</code></pre>\n",
                        "// votre code ici"
                      )
                    }
                    title="Bloc de code"
                  >
                    <FileCode className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    onClick={() =>
                      insertHtml(
                        "<div class=\"blog-callout\"><span class=\"callout-label\">Astuce</span><p>Texte du conseil...</p></div>\n",
                        "Texte du conseil..."
                      )
                    }
                    title="Encadré / callout"
                  >
                    <Quote className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                </div>
                <textarea
                  ref={contentRef}
                  value={form.content}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, content: e.target.value }))
                  }
                  rows={14}
                  placeholder="<p>Contenu de l'article en HTML...</p>"
                  className={cn(inputCls, "font-mono text-xs leading-relaxed")}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Placez le curseur là où vous voulez insérer un élément puis
                  cliquez sur un bouton. Sélectionnez du texte avant
                  d&apos;appliquer gras / italique.
                </p>
              </Field>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <GhostButton
                type="button"
                onClick={() => setModalOpen(false)}
              >
                Annuler
              </GhostButton>
              <CharcoalButton type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : "Enregistrer"}
              </CharcoalButton>
            </div>
          </form>
        </Modal>
      </div>

      {/* ── Sidebar settings ─────────────────────────────── */}
      <div className="mt-12 xl:mt-0">
        <PageHeader
          title="Paramètres du blog"
          subtitle="Contenu du panneau latéral"
        />
        <AdminCard className="p-5">
          <div className="space-y-4">
            <Field label="Titre du widget « À propos »">
              <input
                type="text"
                value={aboutTitle}
                onChange={(e) => setAboutTitle(e.target.value)}
                className={inputCls}
                placeholder="À propos du blog"
              />
            </Field>

            <Field label="Texte du widget « À propos »">
              <textarea
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                rows={5}
                className={cn(inputCls, "resize-none")}
                placeholder="Description du blog..."
              />
            </Field>

            <div className="flex items-center gap-3">
              <CharcoalButton
                type="button"
                onClick={saveSettings}
                disabled={settingsSaving}
              >
                <Save className="h-4 w-4" />
                {settingsSaving
                  ? "Enregistrement..."
                  : "Enregistrer"}
              </CharcoalButton>
              {settingsSaved && (
                <span className="flex items-center gap-1.5 text-sm text-green-600">
                  <Check className="h-4 w-4" />
                  Enregistré
                </span>
              )}
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}